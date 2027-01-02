# Transcribing amps into the ValveLab catalog

This is the rulebook for turning a source document (schematic and/or layout PDF or image) into a catalog entry. **Read it fully before starting.** The reference example is `src/data/amps/fender/champ-5f1.amp.ts`: copy its structure.

## Ground rules

1. **Be faithful to the source.** Values exactly as printed (`68K`, `.02µF`, `1 MEG`, `25-25` → `25µF` / `25V`). Every part and connection on the drawing goes in. Never "fix", modernize or guess silently.
2. **When unsure, say so.** Illegible value? Put your best reading and list it in `verificationNote` ("R14 value unclear: read as 47K"). Every entry is `verification: "needs-review"` (published, awaiting community review; `"draft"` is an accepted alias).
3. **Layouts: follow the manufacturer's drawing when the source has one.** `source: { kind: "manufacturer", ... }`. Positions measured off the drawing. If the source has no layout page, **don't invent one**: leave `layout` out.
4. **One entry per distinct circuit document.** Exact duplicates (e.g. `5F4 NPTw2.pdf` and `5F4 NPTw2 (1).pdf`) become one entry listing both in `sources`. A document with several models' schematics → one entry per model.
5. **Only touch your own maker folder** (`src/data/amps/<maker>/`). Apart from its line in `src/lib/sim/original-cabs.ts`, never edit shared code (`src/lib`, `src/components`, `src/data/guides.ts`, `catalog.ts`, scripts). If something can't be expressed, use the generic `block`/`xfmr` symbols or `generic` fixture and mention it in your final report.
6. **Never commit source PDFs/images** or anything outside `src/data/amps/<maker>/`.
7. **Safety text stays.** Use `standardBuildGuide` / `standardBiasing` (`src/data/guides.ts`); add amp-specific steps through `extraSteps` / `finalNotes`. Flag death caps (`deathCap: true`) and 2-prong cords.

## Files and naming

- File: `src/data/amps/<maker>/<family>-<code>.amp.ts`, default-exporting one `AmpEntry` (entries pulled back from the live database after in-app edits are `.amp.json` instead; edit those as JSON). Example: `src/data/amps/fender/deluxe-5e3.amp.ts`.
- `slug`: `<maker>-<family>-<code>`, lowercase, hyphens: `fender-deluxe-5e3`, `marshall-jtm45-1987`. Must be unique.
- `name`: how players say it: `"Deluxe 5E3"`, `"Deluxe Reverb AB763"`, `"JTM45"`.
- `maker` exactly: `Fender`, `Marshall`, `Vox`, `Weber`, `Gibson`, `Ampeg`, `Mesa Boogie`, `Hiwatt`, … (consistent spelling within a maker!)
- `family`: model line (`Champ`, `Deluxe`, `Twin Reverb`, `Bassman`…). `code`: circuit code (`5E3`, `AB763`, `1959`). `years`, `era` (`Tweed`, `Brown`, `Blonde`, `Blackface`, `Silverface`, `Plexi`, …).
- `kit`: `{ seller, url }` for amps sold as a kit. Only add an address you have seen on the seller's own site; never guess one.
- `sources`: paths relative to the uploads root, e.g. `Amps1/Fender/Deluxe/5E3 NPTw1.pdf`, with `pages` and what each page `contains`.

The catalog registry is generated: just add the file. `npm run validate` regenerates it.

## Workflow for one amp

```bash
# 1. look at the source
pdfinfo "/home/user/amp-sources/Amps1/Fender/Deluxe/5E3 NPTw1.pdf"
pdftoppm -r 100 -png "/home/user/amp-sources/.../5E3 NPTw1.pdf" /tmp/work/5e3      # → 5e3-1.png, 5e3-2.png
# view whole pages with the Read tool, then zoom with a coordinate grid:
python3 -I scripts/grid.py /tmp/work/5e3-1.png /tmp/work/g.png --dpi 100 --crop 0,2,9,8 --zoom 1.3
```

2. **Parts list first.** Write down every component with its value as printed, and every tube with its pin numbers. Assign refs in signal order (R1, R2…, C1…, V1a/V1b for dual triodes).
3. **Schematic** (`schematic`): place parts on a 10-unit grid (all x/y multiples of 10). Keep the source's general arrangement: inputs left, power amp right, power supply along the bottom. Connect with `w("PART.pin", "PART.pin")`. Use net labels (`B+1`, `B+2`…, with `voltages: { net: "+340V" }` when the source gives voltages) instead of long wires across the drawing. **Labels are only for supplies, bias, heaters and a few long links that the source itself letters. Everything else must be wired part to part, as the source draws it:** each tube stage with its plate, grid and cathode parts around it, tone stacks, phase inverter, reverb and vibrato sections, power supply. Never lay the parts out in rows with a label on every pin: it is electrically correct but nobody can read it, and the validator rejects it. Good examples: `deluxe-reverb-ab763.amp.ts`, `concert-6g12a.amp.ts`. Tube `pinNums` and `voltages` from the source.
4. **Layout** (`layout`, only if the source has one): see below.
5. **Entry metadata**: specs, `standardBuildGuide({...})`, `standardBiasing({...})`, `mods` (only well-known, safe ones, or ones the source documents; `[]` is fine), `standardHardware({...})`.
   Give a mod a `patch` when it's a clear circuit change, so readers can switch it on in the schematic (see the 5F1's mods for examples): `removeWires` (by id, or by `{ a, b }` ends, since stock wire ids are just numbers), `removeParts`, `changeParts` (`{ id, set: {...} }`, e.g. move a part to make room), `addParts`, `addWires`. Give added parts and wires ids starting `mod-` and refs that don't clash with the stock circuit. Wire ends must land on real pins; the validator applies every patch and checks this. Text-only mods (a bigger speaker, a grounded cord) need no patch.
6. **Speakers**: add a line for the amp to `src/lib/sim/original-cabs.ts`, which the Listen tab starts from: how many, which (the nearest model in `src/lib/sim/speakers.ts`), open or closed back. Mark it `fitted` only if the sheet says so or you're sure of the amp, `guess` if not, `paired` for a head or kit sold without speakers. `null` for an effect unit. First match wins, so check that an earlier pattern doesn't catch the new slug.
7. **Validate**: `npm run validate -- <slug>` until **0 errors**. It also type-checks: only use fields that exist in the types (`src/lib/schematic/types.ts`, `src/lib/layout/types.ts`, `src/data/types.ts`), because the deploy fails on type errors. Fix warnings too: they mean the drawing is misleading (wires over unrelated pins look connected).
8. **Look at it**: start your own dev server once (`npx next dev -p <your port> &`), then `node scripts/shot.mjs <slug> /tmp/shots http://localhost:<port>` and Read the PNGs. Fix overlapping parts/labels and crossed-through pins. Compare against the source side by side.
9. **Commit** the amp file: `git add src/data/amps/<maker>/ src/lib/sim/original-cabs.ts && git commit -m "Add <Maker> <name>"`.
10. **Publish it right away**, in this order, so migration timestamps stay in order across agents working in parallel:
   1. `git pull --rebase origin main`
   2. `npm run catalog:migration -- <slug>`. The live catalog is the database, so an entry only goes live through a migration. This writes `supabase/migrations/<timestamp>_catalog_<slug>.sql`; never edit those by hand.
   3. `git add supabase/migrations/ && git commit -m "Migration for <slug>" && git push origin HEAD:main`
   4. If the push is rejected: `git reset --hard HEAD~1` (drops only that migration commit), then repeat from step 1 (up to 4 times).

   Each finished entry goes live as "needs review"; don't batch them up.

**Revising an existing entry** (adding its layout page, fixing a value): edit its file (`.amp.ts`, or `.amp.json` for entries that maintainers have edited in the app), then the same steps 7–9. The migration is an update based on the last committed revision. If a maintainer has edited the entry in the app since, the update is held for them to decide instead of overwriting their work, so first run `npm run catalog:pull` when you can (it needs the Supabase URL and publishable key) and note in your report which entries you revised.

**Panel labels**: pots get a panel label (Volume, Treble, Speed...) derived from the first control name in their `role`, so start a pot's role with it ("Volume control (1M audio)..."). Set `panel: "..."` only when the drawing names a control differently (e.g. `panel: "Depth"`), or on switches and jacks that have a panel name.

## Schematic symbols and their pins

| kind | pins | notes |
|---|---|---|
| `resistor`, `capacitor`, `fuse`, `switch`, `lamp`, `choke` | `1`, `2` | at rot 90, pin 1 is on top |
| `ecap` | `+`, `-` | |
| `pot` | `cw`, `ccw`, `w` (wiper) | `ccw` = lug 1, `w` = lug 2, `cw` = lug 3 |
| `diode` | `a`, `k` | |
| `triode` | `P`, `G`, `K` | one per half: `V1a`, `V1b`; `pinNums` per half |
| `pentode` | `P`, `G1`, `G2`, `K` | power tubes and EF86-type; suppressor/G3 tied as drawn (use a wire/label to K) |
| `rectifier` | `P1`, `P2`, `F1`, `F2` | B+ off a filament pin, as drawn |
| `ot` | `P`, `BP`, `S1`, `S2` | single-ended OT only |
| `xfmr` | from `windings` | **use for every power transformer, every push-pull OT, chokes with taps, reverb transformers.** `windings: [{ side: "L", pins: ["P1","CT","P2"], label: "Primary" }, { side: "R", pins: ["S1","S2"], label: "8Ω" }]` |
| `jack` | `T`, `S` | |
| `jacksw` | `T`, `S`, `SW` | switched input jacks (SW touches tip with no plug) |
| `spdt` | `C`, `A`, `B` | standby, bright, selector switches |
| `mswitch` | `A` (common), `A1`, `A2`…; second pole `B`, `B1`… | any other switch: `poles` (1–12), `throws` (1–24), optional `throwNames: ["Bright", "Normal"]`, `centerOff: true` (on-off-on), `spread` (more room between poles). The first pole's common is at (-30,0); its throws are 20 apart at x = 30, centered on it; later poles are below |
| `speaker` | `+`, `-` | |
| `acin` | `L`, `N`, `E` | 3-prong; a 2-prong cord is a `block` with pins `L`, `N` |
| `block` | from `blockPins` | anything else: reverb tank, vibrato opto/roach (`neon+`, `neon-`, `LDR1`, `LDR2`), transistors, footswitch: `blockPins: [{ name: "in", side: "L", label: "input" }, …]` |
| `ground`, `junction`, `netlabel` | `g`, `j`, `n` | use junctions for T-connections (where 3+ wires meet away from a pin) |

A rectifier with its own cathode (EZ80, EZ81, 6CA4, 6X4…) = `rectifier` with `cathode: true`: B+ comes off pin `K`, and `F1`/`F2` are only the heater. Heaters are usually not drawn on schematics: add an annotation saying which pins get 6.3V, like the 5F1. A dual or triple pot = one `pot` with `gangs: 2` or `3` (pins `cw2`, `ccw2`, `w2`, `cw3`… for the later sections, each 60 below the last plus `spread`); sections of different values go in `values` (`value: "1M audio", values: ["250K linear"]`); if its sections are drawn far apart, two `pot` parts (`VR1a`, `VR1b`) with the same `link: "vr1"`. Switch poles drawn apart work the same way (`SW1a`, `SW1b`, `link: "sw1"`); they need the same number of positions.

## Layouts (factory drawings)

Coordinates are **page inches at 100 dpi** (read them off `scripts/grid.py`). Set `chassis: { x, y, w, h }` to the chassis outline on the page and `notToScale: true`. Factory layouts draw the chassis flattened out, with dashed lines where it folds: copy those as `chassis.folds` (`{ y }` for a horizontal fold, `{ x }` for a vertical one) and name each face in `chassis.panels` (`{ x, y, label }`, e.g. "Control panel", "Chassis pan", "Tube panel"), placed where the label doesn't cover a fixture. Wires are drawn as curves automatically: single spans sag a little (`curve` adjusts it, 0 = straight) and wires with `via` points curve smoothly through them, so add `via` points only where the original routes a wire around something.

- **Boards**: `{ id: "MB", kind: "eyelet" | "turret" | "tagstrip", rect: [x, y, w, h], terminals: { name: [x, y], … } }`, one entry per eyelet/turret/lug, named meaningfully (`bB1`, `tG2`…). Regular grids can use `rows/cols/pitch` instead.
- **Fixtures** (`kind`, terminals):
  - `octal` 1–8, `noval` 1–9, `mini7` 1–7: bottom view; `rot` (any degrees) rotates so pin 1 lands where the drawing has it (pin 1 sits 22.5° (octal) / 36° (noval) / 45° (mini7) clockwise from 12 o'clock at `rot: 0`).
  - `pot` 1, 2, 3; `jack` tip, sleeve; `jacksw` tip, sleeve, sw; `iec` L, N, E; `fuse`/`switch`/`lamp` 1, 2; `groundlug` g; `joint` j (free solder joint between leads, e.g. stacked parts).
  - `transformer`: `leads: [{ name, color, label, at?: [dx, dy] }]`, `shape: "circle"` for Fender-style drawings.
  - `generic`: `terminals: { name: [dx, dy] }` (offsets from center): pots with switches, cap cans, reverb tanks, tag strips on brackets, grommets.
  - `pinMap` maps each terminal to the schematic pin it *is*: `{ "5": "V2.G1" }`. `part` names the schematic part for selection.
- **Placements**: each board-mounted part: `{ part: "R3", leads: { "1": "MB.tB3", "2": "MB.bP1" } }`.
- **Wires**: `lw(a, b, color, { via?: [[x, y], …], style?: "twisted" | "shielded", note? })`. Colors: `red` B+, `black` ground, `yellow` signal, `green` heaters, `blue` OT plate, `white`/`brown`/`lightblue` mains, `greenyellow` earth, `redyellow` HV CT, `bare` jumpers/bus. Use the lead colors the drawing names.
- Ground lugs (`groundlug`) are all bonded through the chassis.

The validator compares every layout connection with the schematic: **0 errors required**. Most errors are a pinMap/placement pointing at the wrong pin, or a missing jumper.

## Reporting

End with: entries added (slug + source file), documents skipped and why (duplicates, not a guitar amp, unreadable, no schematic), uncertain values per entry, and any symbol/fixture you wished existed.
