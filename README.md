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

## Adding a catalog amp

Copy `src/data/amps/5f1.ts`, transcribe the circuit, add it to `CATALOG` in `src/data/catalog.ts`. Leave `verification: "draft"` until someone has checked every value against a reference schematic.

## Roadmap

- AI-assisted import: upload a scanned schematic, Claude vision drafts the JSON, a human reviews it in the editor
- More catalog circuits (see "Coming next" on the home page)
- Layout/wiring diagrams (eyelet board and chassis views) alongside schematics
- Sharing/forking public designs; electrical rule checks (unconnected pins, cap voltage ratings vs. node voltage)
