# ValveLab

A catalog of classic guitar-amp circuits as **interactive schematics**, with build guides, biasing help, parts sourcing, and an editor for modifying circuits or designing new ones. Desktop-first, works on mobile.

```bash
npm install
cp .env.example .env.local   # optional: fill in Supabase values to enable sign-in
npm run dev                  # http://localhost:3000
```

Without Supabase env vars the app runs fully, saving designs in the browser only.

## Accounts (Supabase + Google sign-in)

- `supabase/migrations/` holds the database schema. The Supabase GitHub integration applies it on push to `main`.
- `designs` table: one row per saved design. **Row Level Security is on**: users can only read/write their own rows; signed-out visitors have no access.
- Sign-in is Google OAuth via Supabase Auth (`src/components/AuthProvider.tsx`, `src/app/auth/callback/route.ts`).
- Signed-out users save to the browser; on first sign-in those designs move into the account.
- Env vars (Vercel + `.env.local`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (or `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Both are public by design. Never add the secret/service-role key.

## Community review

Catalog entries are published as **needs review** (`verification: "needs-review"` in the amp file; the older `"draft"` means the same). On an amp's Schematic tab, **Review** turns on review mode:

- Parts are colored by status: checked by you, checked by others, issue reported, not checked.
- Reviewers step through the parts in reference order and mark each one **Looks right** or **Report an issue** (wrong value, rating or connection, with a suggested correction and notes).
- Each reviewer gives the entry an overall sign-off: *matches the originals* or *needs changes*.

Reviews live in Supabase (`part_reviews`, `amp_signoffs`, plus `profiles` for the reviewer's display name, copied from Google at sign-up). Anyone can read them, and only the author can change their own. Once reviews support it, a maintainer fixes any reported issues in the amp file and sets `verification: "verified"`.

## Themes

Light, dark or follow the system (header button). In dark mode the schematic and wiring drawings go dark as well; **Light drawing** in the viewer toolbar keeps just the drawings light. Colors come from CSS variables in `src/app/globals.css`: the Tailwind color scales are mirrored under `html.dark`, and the drawings use `--sch-*` / `--lay-*` variables.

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
| `src/lib/designs.ts` | `DesignStore` interface with browser (localStorage) and account (Supabase) implementations |

## Wiring layouts

Each catalog amp can include a physical wiring layout (`src/data/amps/*-layout.ts`, types in `src/lib/layout/types.ts`), linked to its schematic:

- **Boards** (eyelet, turret, tag strip) with terminals like `MB.t5`; **fixtures** (tube sockets drawn as bottom views, pots, jacks, transformers with lead colors, ground lugs) with terminals like `V2.5` or `PT.red1`.
- **Placements** put schematic parts on board terminals (`R3: lead 1 → MB.t6`); fixtures map their terminals to schematic pins (`V2.5 → V2.G1`).
- **Wires** connect terminals, with a color and optional bend points. Coordinates are in inches for future 1:1 printing.
- **Source policy:** follow the manufacturer's original layout (Fender, Marshall, Vox, Gibson…) whenever one has been provided, and record it in `source`. A `valvelab` source marks an interim layout or one for an original design.
- `buildLayoutModel` (in `src/lib/layout/geometry.ts`) computes the physical connections and **checks them against the schematic**, reporting missing connections, shorts, unknown terminals and unplaced parts. The viewer shows the result, and selections highlight in both views.

## Adding a catalog amp

Copy `src/data/amps/5f1.ts` (and optionally `5f1-layout.ts`), transcribe the circuit, add it to `CATALOG` in `src/data/catalog.ts`. The Wiring view's check must show no errors. Leave `verification: "draft"` until someone has checked every value against a reference schematic.

## Roadmap

- AI-assisted import: upload a scanned schematic, Claude vision drafts the JSON, a human reviews it in the editor
- More catalog circuits (see "Coming next" on the home page)
- Wiring layouts: guided step-by-step wiring mode, 1:1 printing, and a layout editor for user designs
- Sharing/forking public designs; electrical rule checks (unconnected pins, cap voltage ratings vs. node voltage)
