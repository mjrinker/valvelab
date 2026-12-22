//! The per-sample loop of ValveLab's amp solver (see src/lib/sim/solver.ts for the
//! method). TypeScript builds the circuit and its matrices; this steps it in time.
//!
//! The interface is plain exported functions over the module's memory, no bindings
//! generator: TypeScript allocates f64 buffers with `alloc`, fills them, and passes
//! pointers. Every solver is a handle returned by `init`.

#![allow(clippy::missing_safety_doc)]

use std::slice;

/// Dot product, two lanes at a time with WebAssembly SIMD (plain loop elsewhere).
#[inline(always)]
fn dot(a: &[f64], b: &[f64]) -> f64 {
    let n = a.len().min(b.len());
    #[cfg(all(target_arch = "wasm32", target_feature = "simd128"))]
    {
        use core::arch::wasm32::*;
        let mut acc0 = f64x2_splat(0.0);
        let mut acc1 = f64x2_splat(0.0);
        let mut i = 0;
        unsafe {
            while i + 4 <= n {
                let pa = a.as_ptr().add(i) as *const v128;
                let pb = b.as_ptr().add(i) as *const v128;
                acc0 = f64x2_add(acc0, f64x2_mul(v128_load(pa), v128_load(pb)));
                acc1 = f64x2_add(acc1, f64x2_mul(v128_load(pa.add(1)), v128_load(pb.add(1))));
                i += 4;
            }
        }
        let acc = f64x2_add(acc0, acc1);
        let mut s = f64x2_extract_lane::<0>(acc) + f64x2_extract_lane::<1>(acc);
        while i < n {
            s += a[i] * b[i];
            i += 1;
        }
        s
    }
    #[cfg(not(all(target_arch = "wasm32", target_feature = "simd128")))]
    {
        let mut s = 0.0;
        for i in 0..n {
            s += a[i] * b[i];
        }
        s
    }
}

const GRID_K: f64 = 6.0;
const SP_MIN: f64 = -40.0;
const SP_MAX: f64 = 40.0;
const SP_STEP: f64 = 1.0 / 16.0;

fn softplus_exact(x: f64) -> f64 {
    if x > 30.0 {
        x
    } else {
        x.exp().ln_1p()
    }
}

/// softplus and its slope from a table, cubic Hermite between points (as tubes.ts).
struct SoftplusTable {
    v: Vec<f64>,
    d: Vec<f64>,
}

impl SoftplusTable {
    fn new() -> Self {
        let n = ((SP_MAX - SP_MIN) / SP_STEP).round() as usize + 1;
        let mut v = Vec::with_capacity(n);
        let mut d = Vec::with_capacity(n);
        for i in 0..n {
            let x = SP_MIN + i as f64 * SP_STEP;
            v.push(softplus_exact(x));
            d.push(1.0 / (1.0 + (-x).exp()));
        }
        SoftplusTable { v, d }
    }

    #[inline(always)]
    fn eval(&self, x: f64) -> (f64, f64) {
        if x <= SP_MIN {
            let e = x.exp();
            return (e, e);
        }
        if x >= SP_MAX {
            return (x, 1.0);
        }
        let t = (x - SP_MIN) / SP_STEP;
        let n = self.v.len();
        let i = (t.floor() as usize).min(n - 2);
        let f = t - i as f64;
        let (v0, v1) = (self.v[i], self.v[i + 1]);
        let (m0, m1) = (self.d[i] * SP_STEP, self.d[i + 1] * SP_STEP);
        let f2 = f * f;
        let f3 = f2 * f;
        let val = (2.0 * f3 - 3.0 * f2 + 1.0) * v0 + (f3 - 2.0 * f2 + f) * m0 + (-2.0 * f3 + 3.0 * f2) * v1 + (f3 - f2) * m1;
        let der = ((6.0 * f2 - 6.0 * f) * v0 + (3.0 * f2 - 4.0 * f + 1.0) * m0 + (-6.0 * f2 + 6.0 * f) * v1 + (3.0 * f2 - 2.0 * f) * m1) / SP_STEP;
        (val, der)
    }
}

#[derive(Clone, Copy)]
struct Dev {
    /// 0 diode, 1 triode, 2 pentode
    kind: u8,
    /// First port and first output index
    q0: usize,
    o0: usize,
    kg1: f64,
    kg2: f64,
    inv: f64,
    ex: f64,
    kp: f64,
    kvb: f64,
}

const VT: f64 = 0.02585 * 1.75;

impl Dev {
    fn ports(&self) -> usize {
        match self.kind {
            0 => 1,
            1 => 2,
            _ => 3,
        }
    }
    fn outs(&self) -> usize {
        self.ports()
    }

    /// Currents into `out`, and (if `jac`) their derivatives, row-major outs × ports.
    #[inline(always)]
    fn eval(&self, sp: &SoftplusTable, v: &[f64], out: &mut [f64], jac: Option<&mut [f64]>) {
        match self.kind {
            0 => {
                let x = v[0];
                let lim = 0.9;
                if x < lim {
                    let e = 2.5e-9 * (x / VT).exp();
                    out[0] = e - 2.5e-9;
                    if let Some(j) = jac {
                        j[0] = e / VT;
                    }
                } else {
                    let e = 2.5e-9 * (lim / VT).exp();
                    out[0] = e * (1.0 + (x - lim) / VT);
                    if let Some(j) = jac {
                        j[0] = e / VT;
                    }
                }
            }
            1 => {
                let (vgk, vpk) = (v[0], v[1]);
                let (mut ip, mut dg, mut dp) = (0.0, 0.0, 0.0);
                if vpk > 0.0 {
                    let s = (self.kvb + vpk * vpk).sqrt();
                    let (spv, sg) = sp.eval(self.kp * (self.inv + vgk / s));
                    let e1 = (vpk / self.kp) * spv;
                    if e1 > 0.0 {
                        ip = (self.ex * e1.ln()).exp() / self.kg1;
                        if jac.is_some() {
                            let di = self.ex * ip / e1;
                            dg = di * vpk * sg / s;
                            dp = di * (spv / self.kp - sg * vgk * vpk * vpk / (s * s * s));
                        }
                    }
                }
                let (gv, gd) = sp.eval(GRID_K * (vgk + 0.3));
                let rg = 1500.0;
                out[0] = ip;
                out[1] = gv / GRID_K / rg;
                if let Some(j) = jac {
                    j[0] = dg;
                    j[1] = dp;
                    j[2] = gd / rg;
                    j[3] = 0.0;
                }
            }
            _ => {
                let (vgk, vsk, vpk) = (v[0], v[1], v[2]);
                let (mut ip, mut d_g, mut d_s, mut d_p) = (0.0, 0.0, 0.0, 0.0);
                if vsk > 0.0 && vpk > 0.0 {
                    let s = if vsk > 1.0 { vsk } else { 1.0 };
                    let (spv, sg) = sp.eval(self.kp * (self.inv + vgk / s));
                    let e1 = (vsk / self.kp) * spv;
                    if e1 > 0.0 {
                        let at = (vpk / self.kvb).atan();
                        let pe = (self.ex * e1.ln()).exp() / self.kg1;
                        ip = pe * at;
                        if jac.is_some() {
                            let de = self.ex * ip / e1;
                            d_g = de * vsk * sg / s;
                            d_s = de * (spv / self.kp - if vsk > 1.0 { sg * vgk * vsk / (s * s) } else { 0.0 });
                            let r = vpk / self.kvb;
                            d_p = (pe / self.kvb) / (1.0 + r * r);
                        }
                    }
                }
                let sc = vsk * self.inv + vgk;
                let is = if sc > 0.0 { (self.ex * sc.ln()).exp() / self.kg2 } else { 0.0 };
                let (gv, gd) = sp.eval(GRID_K * (vgk + 0.3));
                let rg = 500.0;
                out[0] = ip;
                out[1] = is;
                out[2] = gv / GRID_K / rg;
                if let Some(j) = jac {
                    j[0] = d_g;
                    j[1] = d_s;
                    j[2] = d_p;
                    let ds = if sc > 0.0 { self.ex * is / sc } else { 0.0 };
                    j[3] = ds;
                    j[4] = ds * self.inv;
                    j[5] = 0.0;
                    j[6] = gd / rg;
                    j[7] = 0.0;
                    j[8] = 0.0;
                }
            }
        }
    }
}

struct Coil {
    k: usize,
    /// Offset into the flattened coil arrays
    off: usize,
    gamma: Vec<f64>,
}

struct Solver {
    d: usize,
    m: usize,
    nu: usize,
    ny: usize,
    cap_c: Vec<f64>,
    cap_v: Vec<f64>,
    cap_i: Vec<f64>,
    coils: Vec<Coil>,
    coil_i: Vec<f64>,
    coil_v: Vec<f64>,
    coil_vn: Vec<f64>,
    sup_u: Vec<f64>,
    devs: Vec<Dev>,
    row_q0: Vec<usize>,
    row_q1: Vec<usize>,
    k: Vec<f64>,
    pu: Vec<f64>,
    yu: Vec<f64>,
    yi: Vec<f64>,
    h: f64,
    trap: bool,
    cur: Vec<f64>,
    u: Vec<f64>,
    p: Vec<f64>,
    vport: Vec<f64>,
    fout: Vec<f64>,
    jm: Vec<f64>,
    jtmp: Vec<f64>,
    a: Vec<f64>,
    piv: Vec<usize>,
    f: Vec<f64>,
    dv: Vec<f64>,
    y: Vec<f64>,
    have_lu: bool,
    /// Newton iterations allowed per step (fewer when playing live, to bound the time)
    max_iter: u32,
    iterations: f64,
    factorizations: f64,
    unconverged: f64,
    sp: SoftplusTable,
}

fn lu_factor(a: &mut [f64], piv: &mut [usize], n: usize) {
    for c in 0..n {
        let mut p = c;
        let mut best = a[c * n + c].abs();
        for r in (c + 1)..n {
            let v = a[r * n + c].abs();
            if v > best {
                best = v;
                p = r;
            }
        }
        piv[c] = p;
        if p != c {
            for k in 0..n {
                a.swap(c * n + k, p * n + k);
            }
        }
        let mut d = a[c * n + c];
        if d == 0.0 {
            d = 1e-30;
        }
        for r in (c + 1)..n {
            let f = a[r * n + c] / d;
            a[r * n + c] = f;
            if f == 0.0 {
                continue;
            }
            for k in (c + 1)..n {
                a[r * n + k] -= f * a[c * n + k];
            }
        }
    }
}

fn lu_solve(a: &[f64], piv: &[usize], b: &mut [f64], n: usize) {
    for c in 0..n {
        let p = piv[c];
        if p != c {
            b.swap(c, p);
        }
    }
    for c in 0..n {
        let bc = b[c];
        if bc != 0.0 {
            for r in (c + 1)..n {
                b[r] -= a[r * n + c] * bc;
            }
        }
    }
    for r in (0..n).rev() {
        let mut s = b[r];
        for k in (r + 1)..n {
            s -= a[r * n + k] * b[k];
        }
        let d = a[r * n + r];
        b[r] = s / if d == 0.0 { 1e-30 } else { d };
    }
}

impl Solver {
    fn eval_devices(&mut self, with_jac: bool) {
        let m = self.m;
        for di in 0..self.devs.len() {
            let dv = self.devs[di];
            let np = dv.ports();
            let no = dv.outs();
            let (q0, o0) = (dv.q0, dv.o0);
            if with_jac {
                dv.eval(&self.sp, &self.vport[q0..q0 + np], &mut self.fout[o0..o0 + no], Some(&mut self.jtmp[..no * np]));
                for r in 0..no {
                    for c in 0..np {
                        self.jm[(o0 + r) * m + q0 + c] = self.jtmp[r * np + c];
                    }
                }
            } else {
                dv.eval(&self.sp, &self.vport[q0..q0 + np], &mut self.fout[o0..o0 + no], None);
            }
        }
    }

    /// Newton with every tube voltage limited separately, as SPICE does: the tubes are
    /// linearised at `vport`, the whole circuit solved, and each voltage then moves
    /// towards its answer by at most 20V (less if it keeps bouncing). One stage's big
    /// swing doesn't hold the others back. Returns the iterations used in all.
    fn solve_limited(&mut self, mut it: u32) -> u32 {
        let (d, m) = (self.d, self.m);
        let mut lim: f64 = 20.0;
        let mut consistent = false;
        let start = it;
        while it < self.max_iter {
            self.eval_devices(true);
            if consistent {
                let mut err: f64 = 0.0;
                for r in 0..d {
                    err = err.max((self.fout[r] - self.cur[r]).abs() / (1e-9 + 1e-5 * self.cur[r].abs()));
                }
                if err < 1.0 {
                    break;
                }
            }
            // (I - J K) i = f(v) + J (p - v)
            for r in 0..d {
                let mut s = self.fout[r];
                for q in self.row_q0[r]..self.row_q1[r] {
                    s += self.jm[r * m + q] * (self.p[q] - self.vport[q]);
                }
                self.f[r] = s;
                for c in 0..d {
                    let mut s = if r == c { 1.0 } else { 0.0 };
                    for q in self.row_q0[r]..self.row_q1[r] {
                        s -= self.jm[r * m + q] * self.k[q * d + c];
                    }
                    self.a[r * d + c] = s;
                }
            }
            lu_factor(&mut self.a, &mut self.piv, d);
            self.factorizations += 1.0;
            lu_solve(&self.a, &self.piv, &mut self.f, d);
            self.cur.copy_from_slice(&self.f);
            consistent = true;
            for q in 0..m {
                let dv = self.p[q] + dot(&self.k[q * d..(q + 1) * d], &self.cur) - self.vport[q];
                if dv.abs() > lim {
                    self.vport[q] += lim * dv.signum();
                    consistent = false;
                } else {
                    self.vport[q] += dv;
                }
            }
            it += 1;
            if (it - start) % 12 == 0 {
                lim *= 0.5;
            }
        }
        self.have_lu = false;
        if !consistent {
            // Out of iterations: at least make the voltages agree with the currents.
            for q in 0..m {
                self.vport[q] = self.p[q] + dot(&self.k[q * d..(q + 1) * d], &self.cur);
            }
        }
        it
    }

    fn step(&mut self, vin: f64) -> f64 {
        let (d, m, nu, ny) = (self.d, self.m, self.nu, self.ny);
        let trap = self.trap;
        let h = self.h;
        let gm = if trap { 2.0 } else { 1.0 };
        let mut j = 0;
        for c in 0..self.cap_c.len() {
            let g = gm * self.cap_c[c] / h;
            self.u[j] = if trap { g * self.cap_v[c] + self.cap_i[c] } else { g * self.cap_v[c] };
            j += 1;
        }
        for cg in &self.coils {
            for i in 0..cg.k {
                let mut hist = self.coil_i[cg.off + i];
                if trap {
                    for l in 0..cg.k {
                        hist += (h / 2.0) * cg.gamma[i * cg.k + l] * self.coil_v[cg.off + l];
                    }
                }
                self.u[j] = hist;
                j += 1;
            }
        }
        for s in &self.sup_u {
            self.u[j] = *s;
            j += 1;
        }
        self.u[j] = vin;

        for q in 0..m {
            self.p[q] = dot(&self.pu[q * nu..(q + 1) * nu], &self.u);
            self.vport[q] = self.p[q] + dot(&self.k[q * d..(q + 1) * d], &self.cur);
        }

        let mut it: u32 = 0;
        let mut use_old = self.have_lu;
        let mut last_err = f64::INFINITY;
        let mut limited = false;
        while it < self.max_iter {
            self.eval_devices(!use_old);
            let mut err: f64 = 0.0;
            for r in 0..d {
                self.f[r] = self.fout[r] - self.cur[r];
                err = err.max(self.f[r].abs() / (1e-9 + 1e-5 * self.cur[r].abs()));
            }
            if err < 1.0 {
                break;
            }
            if use_old && it > 0 && (err > 0.5 * last_err || it >= 10) {
                self.eval_devices(true);
                use_old = false;
            }
            // The straight Newton steps are getting nowhere (a hard-driven, high-gain
            // circuit): finish this sample with each tube voltage limited on its own.
            if limited || it >= 12 {
                it = self.solve_limited(it);
                break;
            }
            if !use_old {
                for r in 0..d {
                    for c in 0..d {
                        let mut s = if r == c { 1.0 } else { 0.0 };
                        for q in self.row_q0[r]..self.row_q1[r] {
                            s -= self.jm[r * m + q] * self.k[q * d + c];
                        }
                        self.a[r * d + c] = s;
                    }
                }
                lu_factor(&mut self.a, &mut self.piv, d);
                self.factorizations += 1.0;
                self.have_lu = true;
                use_old = true;
            }
            last_err = err;
            lu_solve(&self.a, &self.piv, &mut self.f, d);
            let mut scale: f64 = 1.0;
            for q in 0..m {
                let s = dot(&self.k[q * d..(q + 1) * d], &self.f);
                self.dv[q] = s;
                if s.abs() > 20.0 {
                    scale = scale.min(20.0 / s.abs());
                }
            }
            limited = scale < 1.0;
            for c in 0..d {
                self.cur[c] += scale * self.f[c];
            }
            for q in 0..m {
                self.vport[q] += scale * self.dv[q];
            }
            it += 1;
        }
        self.iterations += it as f64;
        if it >= self.max_iter {
            self.unconverged += 1.0;
        }

        for r in 0..ny {
            self.y[r] = dot(&self.yu[r * nu..(r + 1) * nu], &self.u) + dot(&self.yi[r * d..(r + 1) * d], &self.cur);
        }
        let mut j = 0;
        for c in 0..self.cap_c.len() {
            let v = self.y[j];
            j += 1;
            let g = gm * self.cap_c[c] / h;
            self.cap_i[c] = if trap { g * (v - self.cap_v[c]) - self.cap_i[c] } else { g * (v - self.cap_v[c]) };
            self.cap_v[c] = v;
        }
        for cg in &self.coils {
            for i in 0..cg.k {
                self.coil_vn[cg.off + i] = self.y[j];
                j += 1;
            }
            for i in 0..cg.k {
                let mut s = 0.0;
                for l in 0..cg.k {
                    let g = cg.gamma[i * cg.k + l];
                    s += g * if trap { (h / 2.0) * (self.coil_vn[cg.off + l] + self.coil_v[cg.off + l]) } else { h * self.coil_vn[cg.off + l] };
                }
                self.coil_i[cg.off + i] += s;
            }
            for i in 0..cg.k {
                self.coil_v[cg.off + i] = self.coil_vn[cg.off + i];
            }
        }
        self.y[j]
    }
}

static mut SOLVERS: Vec<Option<Box<Solver>>> = Vec::new();

#[allow(static_mut_refs)]
fn solver(h: u32) -> &'static mut Solver {
    unsafe { SOLVERS[h as usize].as_mut().expect("no such solver") }
}

/// A buffer of `n` f64s for TypeScript to fill.
#[no_mangle]
pub extern "C" fn alloc(n: u32) -> *mut f64 {
    let mut v = vec![0.0f64; n as usize];
    let p = v.as_mut_ptr();
    std::mem::forget(v);
    p
}

#[no_mangle]
pub unsafe extern "C" fn dealloc(p: *mut f64, n: u32) {
    drop(Vec::from_raw_parts(p, n as usize, n as usize));
}

/// Builds a solver from a packed description (see AmpSolver.wasmConfig); returns its handle.
#[no_mangle]
#[allow(static_mut_refs)]
pub unsafe extern "C" fn init(cfg: *const f64, len: u32) -> u32 {
    let c = slice::from_raw_parts(cfg, len as usize);
    let mut at = 0;
    let mut next = || {
        let v = c[at];
        at += 1;
        v
    };
    let d = next() as usize;
    let m = next() as usize;
    let nu = next() as usize;
    let ny = next() as usize;
    let ncaps = next() as usize;
    let ngroups = next() as usize;
    let ndev = next() as usize;
    let nsup = next() as usize;
    let cap_c: Vec<f64> = (0..ncaps).map(|_| next()).collect();
    let mut coils = Vec::new();
    let mut off = 0;
    for _ in 0..ngroups {
        let k = next() as usize;
        let gamma: Vec<f64> = (0..k * k).map(|_| next()).collect();
        coils.push(Coil { k, off, gamma });
        off += k;
    }
    let mut devs = Vec::new();
    for _ in 0..ndev {
        devs.push(Dev {
            kind: next() as u8,
            q0: next() as usize,
            o0: next() as usize,
            kg1: next(),
            kg2: next(),
            inv: next(),
            ex: next(),
            kp: next(),
            kvb: next(),
        });
    }
    let row_q0: Vec<usize> = (0..d).map(|_| next() as usize).collect();
    let row_q1: Vec<usize> = (0..d).map(|_| next() as usize).collect();
    let sup_u: Vec<f64> = (0..nsup).map(|_| next()).collect();
    let s = Solver {
        d,
        m,
        nu,
        ny,
        cap_v: vec![0.0; ncaps],
        cap_i: vec![0.0; ncaps],
        cap_c,
        coils,
        coil_i: vec![0.0; off],
        coil_v: vec![0.0; off],
        coil_vn: vec![0.0; off],
        sup_u,
        devs,
        row_q0,
        row_q1,
        k: vec![0.0; m * d],
        pu: vec![0.0; m * nu],
        yu: vec![0.0; ny * nu],
        yi: vec![0.0; ny * d],
        h: 1.0,
        trap: true,
        cur: vec![0.0; d],
        u: vec![0.0; nu],
        p: vec![0.0; m],
        vport: vec![0.0; m],
        fout: vec![0.0; d],
        jm: vec![0.0; d * m],
        jtmp: vec![0.0; 9],
        a: vec![0.0; d * d],
        piv: vec![0; d],
        f: vec![0.0; d],
        dv: vec![0.0; m],
        y: vec![0.0; ny],
        have_lu: false,
        max_iter: 60,
        iterations: 0.0,
        factorizations: 0.0,
        unconverged: 0.0,
        sp: SoftplusTable::new(),
    };
    SOLVERS.push(Some(Box::new(s)));
    (SOLVERS.len() - 1) as u32
}

#[no_mangle]
#[allow(static_mut_refs)]
pub extern "C" fn free_solver(h: u32) {
    unsafe {
        SOLVERS[h as usize] = None;
    }
}

/// New matrices for a time step: [h, trap?, K, Pu, Yu, Yi].
#[no_mangle]
pub unsafe extern "C" fn load_step(h: u32, buf: *const f64) {
    let s = solver(h);
    let (d, m, nu, ny) = (s.d, s.m, s.nu, s.ny);
    let b = slice::from_raw_parts(buf, 2 + m * d + m * nu + ny * nu + ny * d);
    s.h = b[0];
    s.trap = b[1] != 0.0;
    let mut at = 2;
    s.k.copy_from_slice(&b[at..at + m * d]);
    at += m * d;
    s.pu.copy_from_slice(&b[at..at + m * nu]);
    at += m * nu;
    s.yu.copy_from_slice(&b[at..at + ny * nu]);
    at += ny * nu;
    s.yi.copy_from_slice(&b[at..at + ny * d]);
    s.have_lu = false;
}

#[no_mangle]
pub extern "C" fn set_supply(h: u32, i: u32, u: f64) {
    solver(h).sup_u[i as usize] = u;
}

#[no_mangle]
pub extern "C" fn step(h: u32, vin: f64) -> f64 {
    solver(h).step(vin)
}

/// Steps through `n` input samples, writing each output.
#[no_mangle]
pub unsafe extern "C" fn process(h: u32, input: *const f64, output: *mut f64, n: u32) {
    let s = solver(h);
    let i = slice::from_raw_parts(input, n as usize);
    let o = slice::from_raw_parts_mut(output, n as usize);
    for k in 0..n as usize {
        o[k] = s.step(i[k]);
    }
}

#[no_mangle]
pub extern "C" fn y_ptr(h: u32) -> *const f64 {
    solver(h).y.as_ptr()
}

/// At rest: capacitors carry no current and inductors see no voltage.
#[no_mangle]
pub extern "C" fn rest(h: u32) {
    let s = solver(h);
    s.cap_i.iter_mut().for_each(|x| *x = 0.0);
    s.coil_v.iter_mut().for_each(|x| *x = 0.0);
}

/// Limits the Newton iterations per step (60 unless set).
#[no_mangle]
pub extern "C" fn set_max_iter(h: u32, n: u32) {
    solver(h).max_iter = n;
}

/// How many f64s `save_state` writes.
#[no_mangle]
pub extern "C" fn state_len(h: u32) -> u32 {
    let s = solver(h);
    (2 * s.cap_v.len() + 2 * s.coil_i.len() + s.d) as u32
}

/// Writes the circuit's state (capacitor voltage and current, inductor current and
/// voltage, tube currents), so another instance can carry on from the same moment.
#[no_mangle]
pub unsafe extern "C" fn save_state(h: u32, buf: *mut f64) {
    let s = solver(h);
    let b = slice::from_raw_parts_mut(buf, state_len(h) as usize);
    let mut at = 0;
    for a in [&s.cap_v, &s.cap_i, &s.coil_i, &s.coil_v, &s.cur] {
        b[at..at + a.len()].copy_from_slice(a);
        at += a.len();
    }
}

#[no_mangle]
pub unsafe extern "C" fn load_state(h: u32, buf: *const f64) {
    let n = state_len(h) as usize;
    let s = solver(h);
    let b = slice::from_raw_parts(buf, n);
    let mut at = 0;
    for a in [&mut s.cap_v, &mut s.cap_i, &mut s.coil_i, &mut s.coil_v, &mut s.cur] {
        let n = a.len();
        a.copy_from_slice(&b[at..at + n]);
        at += n;
    }
    s.have_lu = false;
}

/// 0: Newton iterations, 1: factorisations, 2: steps that hit the iteration limit
#[no_mangle]
pub extern "C" fn counter(h: u32, which: u32) -> f64 {
    let s = solver(h);
    match which {
        0 => s.iterations,
        1 => s.factorizations,
        _ => s.unconverged,
    }
}
