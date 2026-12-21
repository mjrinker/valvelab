# Roadmap: agreed, not started

Parked by the maintainer for the week of 2026-12-21.

## Wiring diagrams
- Review and edit wiring diagrams (review mode on the Wiring tab, maintainer layout editor).
- Component style options in wiring diagrams: jacks (Cliff vs Switchcraft/Fender), capacitor
  brands, resistor types (carbon comp, carbon film, metal film), etc. Also needed by pricing
  below, so a "68K ½W" can be matched to the right part.

## Parts pricing and cart
- Cart: add catalog amps and designs with quantities; parts pooled across the cart
  (two amps' 68K ½W resistors become one line).
- Price list in the database: vendors (name, URL, shipping rules: flat rate, free-shipping
  threshold) and offers per part spec (SKU, URL, price breaks and/or pack sizes, last checked).
- Optimiser: for each subset of vendors, cheapest way to cover each line's quantity
  (price breaks, packs: e.g. a 10-pack beats 8 singles), plus shipping per vendor used;
  pick the cheapest total. Show per-vendor lists, spares, and savings vs the naive route.
- Price source: admin-maintained list (decided 2026-12-16). Admin UI with CSV import, and an
  admin-only HTTP endpoint that takes a JSON payload of offers (authenticated; upserts by
  vendor + SKU). Mouser/Digi-Key APIs possible later.
- Vendors to start with: Antique Electronic Supply, Tube Depot, Ted Weber, Tubes and More
  (manual list; no public APIs). Amazon needs an Associates account, so not for now.
  Candidates to check: Mojotone, Amplified Parts, CE Distribution, Parts Express.

## Amp sound simulation
- Done (Dec 2026): steps 1–2. `src/lib/sim/`: schematic → circuit (netlist.ts, with a SPICE
  export), Koren tube models (tubes.ts), a fixed-step K-method solver (solver.ts, 2×
  oversampled), and a cabinet filter. `npm run sim -- <slug> <in.wav|--test> <out.wav>`
  renders offline; the Listen tab (amps and designs) uploads, records or uses a sample riff
  and renders in a Web Worker. The Champ renders about 4× faster than real time; big
  push-pull amps take 1.5–2.5 s per second of audio (Node; browsers are similar).
- Speed-ups done: analytic tube derivatives, softplus lookup table, Newton reusing its
  factored Jacobian across samples, state-space step. Next if needed: WebAssembly core,
  solving preamp and power amp as separate stages. A 1× "Quick preview" option exists.
- Not yet modelled: power transformer and rectifier (ideal supply trimmed to the printed
  B+, with sag resistance), reverb tanks, vibrato/tremolo opto and neon blocks, tube
  interelectrode capacitance, output transformer saturation.
- Later: real-time engine (Rust/C++), browser AudioWorklet, then a VST3/AU plugin.
