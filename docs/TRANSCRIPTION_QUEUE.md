# Transcription queue

Work for the nightly agent runs (1am–5am). Take items from the top. When one is published, remove it here in the same commit.

## Follow-ups on published entries
- Layout pages not yet transcribed (schematic-only entries whose PDF has a layout):
  - fender-champ-aa764, fender-vibro-champ-aa764, fender-vibro-champ-ab764
  - fender-concert-aa763
  - fender-princeton-6g2, fender-princeton-aa964
  - fender-deluxe-6g3
  - fender-princeton-reverb-aa1164 (dense, blurry layout), fender-tremolux-6g9 (rotated, low-res layout)
- Older entries still marked `verification: "draft"`: change to `"needs-review"` (cosmetic; both mean the same).

## Fender, wave 1 leftovers
- Concert: 6G12 Brown1, 6G12-A Brown2 (low-res scans; dense harmonic vibrato)
- Princeton Reverb: AA1164 SFRev2, B1270 SFRev2 (AA1164 BFRev1/SFRev1 done)
- Deluxe / Deluxe Reverb: AA763 BF1, AA763 BFRev1, AB763 BF2, AB763 BFRev2, AB868 BFRev3, SF
  - Notes from the first pass on AB763 BFRev2: V1B/V2B share one 820Ω‖25µF cathode network (boxed "A"); reverb recovery V4A and mixer V4B share another (boxed "E"); reverb driver fed through 500pF; return through 100K-L pot → 470K → 3.3M‖10pF into the mixer grid. PI 12AT7, 82K/100K 5% loads, 820Ω feedback into 47Ω tail, 1500 grid stoppers, 470Ω 1W screen resistors. Supply: choke TR2, nodes B/C/D 16µF each, bias −35V.
- Bassman: continue from 6G6-A (done so far: 5B6, 5E6, 5E6-A, 5F6, 5F6-A, 6G6 schematic only; the 6G6 layout page is not transcribed yet). Check `ls src/data/amps/fender` and the Amps1/Fender/Bassman folder for the rest.

## Fender, wave 2
- Bandmaster + Vibrasonic
- Pro
- Super
- Twin

## Fender, wave 3
Already done (usage tests): Harvard 5F10 and 6G10, Bronco, Musicmaster Bass, Studio Bass, Vibrolux 5E11 and 5F11, Tremolux 6G9. Check `ls src/data/amps/fender` before starting a document.
- Tremolux + Vibroverb
- Showman + Vibrolux
- Misc
- Amps2 "Fender AB763 Mods" documents → `mods` on the matching entries

## Then, in order
Marshall, Vox, Weber, Gibson, then everything else in Amps2–Amps9.

## Bargain-bin brands (Supro, Silvertone, Danelectro, Valco and the like)
When the run reaches these, start here:
- **Supro 1624T Dual-Tone** (first, before any other bargain-bin amp): `Amps8/Supro/1624T.pdf`. One-page redraw
  (ClassicTubeAmps): 2× 12AX7 preamp with two channels (volume each, shared tone), 12AX7 tremolo
  (speed, intensity, footswitch jack), 6973 push-pull, 5Y3, 250K 7W bias/cathode network. No layout.
  Maker "Supro", family "Dual-Tone", code "1624T".
- Then the rest of `Amps8/Supro`, `Amps8/Silvertone`, and similar brands.

## Skipped on purpose
- Deluxe 5E3-A NPTw2.pdf: third-party kit layout (Mission Tweedy), not Fender, no schematic.
- Princeton "Woody Princeton Final Draft.jpg": 2020 hobbyist redraw that changes the circuit.
- Concert AB763 BF2: layout only, no schematic.
- Deluxe 5B3 layout page: too low-resolution to trace.

## Known gaps in the formats (candidates for new symbols/fixtures)
- Rheostats (pot with wiper tied to an end) leave an "unconnected lug" validator warning.
- No fixture for a plug in a jack (speaker on a shorting jack), grommets, or board holes.
- Shared-cathode dual triodes (6SC7/6N7): use a placement `leads` override onto the one cathode pin.
- Tube-pin positions: a helper script that prints them would save time.
