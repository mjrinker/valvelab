# ValveLab

A catalog of classic guitar-amp circuits as **interactive schematics**, with build guides, biasing help, parts sourcing, and an editor for modifying circuits or designing new ones. Desktop-first, works on mobile.

```bash
npm install
npm run dev     # http://localhost:3000
```

## How it works

Each schematic is **structured data**, not an image (`src/lib/schematic/types.ts`):

- **parts**: kind, position, rotation, ref, value, rating, role description, tube pin numbers, typical voltages
- **wires**: connect `partId.pin` to `partId.pin`, with optional bend points. They stay attached when parts move.
- **net labels**: same-named labels (B+1, HTR A…) are connected without drawing a wire

Everything else is derived from this data: rendering, click-for-info, node tracing (`computeNets`), the bill of materials, and supplier links.

| Path | What |
|---|---|
| `src/lib/schematic/symbols.tsx` | Symbol library: drawing, pin locations, labels per part kind |
| `src/lib/schematic/geometry.ts` | Pin positions, orthogonal wire routing, net connectivity |
| `src/lib/knowledge.ts` | Per-kind explanations, tube data, supplier search links, BOM builder |
| `src/data/amps/*.ts` | Catalog entries: schematic + build guide + biasing + mods |
| `src/components/SchematicCanvas.tsx` | SVG renderer with pan / zoom / pinch and hit-testing |
| `src/components/Editor.tsx` | Editor: move/rotate/wire/add/delete, undo/redo, save, import/export JSON |
| `src/lib/designs.ts` | `DesignStore` interface (localStorage now; swap in a DB for accounts) |

## Adding a catalog amp

Copy `src/data/amps/5f1.ts`, transcribe the circuit, add it to `CATALOG` in `src/data/catalog.ts`. Leave `verification: "draft"` until someone has checked every value against a reference schematic.

## Roadmap

- Accounts + cloud-saved designs (Supabase auth + Postgres with row-level security behind `DesignStore`)
- AI-assisted import: upload a scanned schematic, Claude vision drafts the JSON, a human reviews it in the editor
- More catalog circuits (see "Coming next" on the home page)
- Layout/wiring diagrams (eyelet board and chassis views) alongside schematics
- Sharing/forking public designs; electrical rule checks (unconnected pins, cap voltage ratings vs. node voltage)
