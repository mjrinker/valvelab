# Transcription queue

Work for the nightly agent runs (1am–5am). Take items from the top. When one is published, remove it here in the same commit.

## Follow-ups on published entries
- Layout pages not yet transcribed (schematic-only entries whose PDF has a layout):
  - fender-champ-aa764, fender-vibro-champ-aa764, fender-vibro-champ-ab764
  - fender-concert-aa763, fender-concert-6g12, fender-concert-6g12a
  - fender-bassman-6g6a, fender-bassman-6g6b (very clear layout), fender-bassman-aa864, fender-bassman-aa165, fender-bassman-ab165, fender-bassman-aa371
  - fender-bandmaster-5e7, fender-bandmaster-5d7 (very clear redrawn layout), fender-bandmaster-6g7, fender-bandmaster-6g7a, fender-bandmaster-ab763, fender-bandmaster-aa763, fender-bandmaster-reverb-aa1069
  - fender-princeton-6g2, fender-princeton-aa964
  - fender-deluxe-6g3, fender-deluxe-reverb-ab763, fender-deluxe-ab763
  - fender-vibrasonic-5g13, fender-vibrasonic-6g13a
  - fender-pro-5c5, fender-pro-5d5, fender-pro-5e5, fender-pro-5e5a, fender-pro-6g5, fender-pro-6g5a, fender-pro-aa763, fender-pro-ab763, fender-pro-reverb-aa165, fender-pro-reverb-aa1069 (all clear layouts)
  - fender-super-5c4, fender-super-5d4, fender-super-5e4a, fender-super-5f4, fender-super-6g4 (very clear layouts)
  - fender-princeton-reverb-aa1164 (dense, blurry layout in BFRev1; the AA1164 SFRev2.pdf page 2 layout is much sharper), fender-tremolux-6g9 (rotated, low-res layout)
- Older entries still marked `verification: "draft"`: change to `"needs-review"` (cosmetic; both mean the same).
- **Mod circuit changes (backfill)**: give each existing entry's clear circuit mods a `patch` so they can be
  switched on in the schematic (see "mods" in docs/TRANSCRIBING.md and the Champ 5F1 for examples). No source
  reading needed: work from the entry's own schematic. About 10 entries per night, alongside new work. Leave
  text-only mods (grounded cord / no death cap, bigger speaker, tube swaps with no wiring change) without a
  patch. Never change the stock circuit; validate to 0 errors, screenshot each with its mods switched on, then
  `npm run catalog:migration -- <slug>` as usual. Remove an entry from this list when done.
  Remaining: bassman-5b6, bassman-5e6, bassman-5e6a, bassman-5f6, bassman-5f6a, bassman-6g6, bronco,
  champ-5b1, champ-5c1, champ-5d1, champ-5e1, champ-800, champ-aa764, concert-aa763, deluxe-26, deluxe-5a3,
  deluxe-5b3, deluxe-5c3, deluxe-5d3, deluxe-5e3, deluxe-6g3, harvard-5f10, harvard-6g10, princeton-5b2,
  princeton-5c2, princeton-5d2, princeton-5e2, princeton-5f2, princeton-5f2a, princeton-6g2, princeton-aa964,
  tremolux-6g9, vibro-champ-aa764, vibro-champ-ab764, vibrolux-5e11, vibrolux-5f11
  (all `fender-…`). The Champ 5F1's remaining mods are text-only on purpose.

## Fender, wave 1 leftovers
- Deluxe / Deluxe Reverb: all done (SF done: fender-deluxe-reverb-sf; AB763 BF2 done: fender-deluxe-ab763, schematic only, with AA763 BF1 as its "AA763 version" mod; AB763 BFRev2 done: fender-deluxe-reverb-ab763, schematic only; AA763 BFRev1 and AB868 BFRev3 folded into it as the "AA763 version" / "AB868 version" mods)
  - Notes from the first pass on AB763 BFRev2: V1B/V2B share one 820Ω‖25µF cathode network (boxed "A"); reverb recovery V4A and mixer V4B share another (boxed "E"); reverb driver fed through 500pF; return through 100K-L pot → 470K → 3.3M‖10pF into the mixer grid. PI 12AT7, 82K/100K 5% loads, 820Ω feedback into 47Ω tail, 1500 grid stoppers, 470Ω 1W screen resistors. Supply: choke TR2, nodes B/C/D 16µF each, bias −35V.
- Bassman: all documents in the folder done (5B6, 5E6, 5E6-A, 5F6, 5F6-A, 6G6, 6G6-A, 6G6-B, AA864, AA165, AB165, AA270 (no layout page), AA371; 6G6 onwards schematic only).

## Fender, wave 2
- Pro: done 5B5 (with 5A5 as its "5A5 version" mod), 5C5, 5D5, 5E5, 5E5-A, 6G5, 6G5-A, AA763, AB763, Pro Reverb AA165, Pro Reverb AB668 (schematic only, no layout page), Pro Reverb AA1069; Woodie skipped (see below). Folder finished.
- Super: done 5B4 (traced from its layout, which is transcribed too), 5C4, 5D4, 5E4-A, 5F4 (two identical copies), 6G4, 6G4-A (schematic only; its layout page is not transcribed), Super Reverb AA763 (schematic only; layout page not transcribed), Super Reverb AB763 (schematic only; layout pages 3-4 not transcribed), Super Reverb AB568 (schematic only; layout page not transcribed), Super Reverb AA1069 (schematic only; layout page not transcribed), Super Reverb AA270 (schematic only; layout page not transcribed), Super Six Reverb, Super Twin (012380), Super Twin Reverb (013606). Folder finished except the layout pages noted
- Twin: done 5C8 (schematic only; layout page not transcribed), 5D8 (schematic only; layout page not transcribed), 5E8 (schematic only; layout page not transcribed), 5E8-A (schematic only; layout page not transcribed), 5F8 (schematic only; layout page not transcribed), 5F8-A (schematic only; layout page not transcribed), 6G8 (schematic only; layout page not transcribed), 6G8-A (schematic only; layout page not transcribed), Twin Reverb AB763 (schematic only; layout page not transcribed), Twin Reverb AA769 (schematic only; layout page not transcribed), Twin Reverb AA270 (schematic only; layout page not transcribed), Twin Reverb 100W Master Volume (drawing 010182, same sheet as the Super Six; page 2 is a later as-built layout, not transcribed). Folder finished except the layout pages noted

## Fender, wave 3
Already done (usage tests): Harvard 5F10 and 6G10, Bronco, Musicmaster Bass, Studio Bass, Vibrolux 5E11 and 5F11, Tremolux 6G9. Check `ls src/data/amps/fender` before starting a document.
- Tremolux + Vibroverb: done Tremolux 5E9-A (schematic only; layout page not transcribed), Tremolux 5G9 (schematic only; layout page not transcribed), Tremolux 6G9-A (schematic only; layout page not transcribed), Tremolux 6G9-B (schematic only; layout page not transcribed), Tremolux AA763 (schematic only; layout page not transcribed), Tremolux AB763 (schematic only; layout page not transcribed), Vibroverb 6G16 (schematic only; layout page not transcribed), Vibroverb AA763 (schematic only; layout page not transcribed), Vibroverb AB763 (schematic only; layout page not transcribed)
- Showman + Vibrolux: done Vibrolux 6G11 (schematic only; layout page not transcribed), Vibrolux 6G11-A (schematic only; layout page not transcribed), Vibrolux AA763 (schematic only; layout page not transcribed), Vibrolux AB763 (one-page source, no layout), Vibrolux Reverb AA964 (schematic only; layout page not transcribed), Vibrolux Reverb AB568 (schematic only; layout page not transcribed), Vibrolux Reverb AA270 (schematic only; page 2 of the source is a different amp, the Vibrolux Reverb with Volume Boost Pedal, drawing 014888: still to do as its own entry), Showman 6G14 (schematic only; layout page not transcribed), Showman 6G14-A (first schematic only; pages 3-4, a second 6G14-A drawing with other values, and the layouts not transcribed), Showman AA763 (schematic only; layout page not transcribed), Showman AB763 (schematic only; layout page not transcribed), Dual Showman Reverb AA768 (one-page source, no layout), Dual Showman Reverb AA769 (one-page source, no layout), Dual Showman Reverb AA270 (one-page source, no layout). Folder finished except the layout pages noted
- Misc: done Reverb Unit 6G15 (schematic only; its very clear layout page is not transcribed), Tone-Master (drawing 041254 rev. B; no layout page), Bantam Bass CFA7003 (schematic only; layout page not transcribed), Quadreverb 100 (drawing 010182 rev. C; schematic only, no layout page), Quadreverb 100 MstrVol (same pages as Twin 100WMstrVol SFRev3, listed as a source of twin-reverb-100w-mv; layout page not transcribed), Quadreverb 135 (drawing 013694; schematic only, no layout page), 30 (drawing 017452; no layout page), 75 (drawing 017419, two states; no layout page), 140 (drawing 016651; no layout page), 300PS (no drawing number on the sheet; no layout page), 400PS Bass (drawing 029049 rev. D; no layout page)
- Amps2 "Fender AB763 Mods" documents → `mods` on the matching entries

## Marshall
- JTM: done 1987 JTM45 [first] (a relabeled 5F6-A sheet; one page, no layout), 1961 JTM45 Lead and 1987T JTM45 Trem (byte-identical files, so one entry: marshall-jtm45-1961; no layout), 1959T JTM100 Trem (no layout). Folder finished.
- 18-watt: done 1974 18W Trem (third-party redraw; schematic only). Its [layout] file is a hobbyist's clone layout: used as a cross-check and listed as a source, not transcribed. Folder finished.
- 20-watt: done 2022T 20W Trem Lead (the sheet itself is the plain 2022 Lead, no tremolo; no layout), 2019 20W (the Bass version; no layout). Folder finished.
- JMP: done 1987 JMP50 (page 1; page 2 is a redraw of it, page 3, the Lead Mark II with 6550s, is its "Lead Mark II version" mod; no layout). 1959 JMP100 Super Lead (page 3; page 2 is its "Mark II" mod; page 1, "100 Watt Amplifier Type #2, c. 1967", is its own entry). 1959T JMP100 Lead Tremolo (one page, no layout). 1987T JMP50 Lead Tremolo (one page, no layout). 1986 JMP50 Bass (page 3; page 1 is a redraw of it, page 2, the Bass MK II with 6550s, is its "Bass Mark II version" mod; no layout). 1992 JMP100 Super Bass (page 1; page 2, the Mark II Bass with 6550s, is its "Bass Mark II version" mod; no layout). 2204 JMP50 Master Volume (1976 sheet, parallel input stages; one page, no layout). 2203 JMP100 Master Volume (one page, no layout). 1989 JMP50 Organ (one page, no layout). 1959 JMP50 Lead (really Marshall drawings 78331-1 to -3: three preamps and two power stages, so six entries: 1987 Lead, 1959 Lead, 2204, 2203, 1986N Bass and 1992N Bass; no layout). 1930 JMP10 (the "10 Watt Tremelo", one page, no layout). 2046 JMP25 Specialist (untitled sheet, one page, no layout). 2060 JMP5 Mercury (transistor preamp, EL84 output; one page, no layout). 2150 JMP100 Powercell (two pages: preamp and power sheet, no layout). 4150 JMP100 Club&Country Bass (titled "Compressor Bass Amp"; own preamp sheet, power sheet shared with the 2150, no layout). 2199, 2099 and 2195 are solid-state: see "Skipped on purpose". Folder finished.
- JCM: done 2204 JCM800 50W (two CAD sheets, no layout; the 4104 file is an identical copy, listed as a source), 2203 JCM800 100W (two CAD sheets, no layout; the 4103 file is an identical copy, listed as a source), 1987 JCM800 Lead (two CAD sheets, no layout), 1959 JCM800 Super Lead (two CAD sheets, no layout), 4010 JCM800 combo (two CAD sheets, no layout), 1959a JCM800 SuperLead (really Marshall's 1981 JCM 800 Lead Series sheets: two preamps and two power stages, so four entries: 1987-1981, 1959-1981, 2204-1981 and 2203-1981; no layout), 1986 JCM800 Bass (one page, no layout), 1992 JCM800 Super Bass (one page, no layout), 4001 JCM800 Studio 15 (page 2, the 1988 CAD sheet, with the voltages of page 1, the 1986 sheet; no layout), 4140 JCM800 Club and Country (one page, also covers the 4145; faint scan, two cap values unreadable; no layout). Folder finished.
- Major: done 1967 Lead 200 and 1978 Bass 200 (one sheet each, no layout), and 200W (an earlier circuit with hand-written service notes, marshall-major-200w; no layout). Folder finished. 2000 series: done 2000 Lead (the 1986 issue, pages 2 and 4; pages 1 and 3, the 1981 issue, are its "1981 issue" mod; no layout), 2001 Bass (same two issues, same treatment; no layout). Folder finished. Artiste: done 2040 Artiste 50W (one hand-drawn sheet, no layout). Folder finished.

## Vox
- AC folder (`Amps1/Vox/AC`): done AC4 (drawing OS/051; no layout); AC10 (drawing OS/008; the US sheet AC10B, V-1-3, is its "US version" mod; AC10 [layout] is only the US sheet's tube placement drawing, so no layout); AC15 [1959] (drawing OS/005), AC15 [1960] (drawing OA/031, checked against AC15, the US sheet V-1-5 of the same circuit); AC30 (drawing OS/065; AC30 Bass, drawing OS/057, and AC30TB Mod, the top boost unit OS/010, are its mods); AC30TB [preamp] with AC30 [power-amp] (two redraws that make one amp); AC30TB Dallas; AC30TB [1978]; AC30TB [1986]; AC30TB [1989]; AC50 [1965] (drawing OS/072), AC50 [1976]; AC100 [1965] (drawing OS/036); AC120 (many values unreadable). The AC folder is finished.
- `Amps1/Vox/Random`: done Cambridge Reverb (page 2 only shows the panels and tube positions, so no layout), Pacemaker, Berkley [preamp] with Berkley [power-amp] (one entry, vox-berkeley). Folder finished.

## Weber
- Weber Original folder (`Amps1/Weber/Weber Original`): each amp has one schematic and one layout JPG. The layouts are clean digital drawings, good for later; none is transcribed yet, so every entry is schematic only. Done: Java, Halle, Heather, Lauren, Lenora 6G3, Maggie, Natalie, Smokin' Joe I, Smokin' Joe II, 5F2H, 5E7M, ReVibe 5H15, Add-a-Verb, ML200 (schematic only: it has no layout). Folder finished except the layouts.
- Skipped: Tore Vibe 5H15T (`Tore Vibe 5H15T Layout.jpg`), a layout with no schematic.
- `Classic 50s American` (one folder per kit, one schematic and one layout JPG each; the layouts are for later too, so entries are schematic only). Done: 5A40, 5A80, 5C1, 5C3, 5C3P, 5C5, 5E3, 5E3P, 5E3x2, 5E7, 5E8A, 5F1, 5F2A, 5F6A, 5F8A, 5G15. Folder finished except the layouts.
- `Classic 60s American` (same arrangement, layouts for later, so entries are schematic only). Done: 6A14, 6A14HP, 6A20, 6A20HP, 6A20x2, 6A40, 6A80, 6G13A, 6G16, 6S100. Folder finished except the layouts.
- `Classic 60s British` (same arrangement, layouts for later). Done: 6M18TMB (one entry with its head, 6M18TMBH, as a mod), 6M18VIB (likewise with 6M18VIBH), 6M36 (likewise with 6M36H), 6M45, 6M45P, 6M50, 6M100, 8CM100, 6M40, 6V30, 6D30, 6H50, 6O100. Folder finished except the layouts.

## Gibson
- `GA` folder (`Amps1/Gibson/GA`): done GA-14 Titan (one page, no layout; the sheet is titled "Lancer", and `GA-6 Lancer.pdf` is a byte-identical copy, listed as a source, so it needs no entry of its own); GA-5 Les Paul Jr. (a 1997 redraw, no layout); GA-5 Skylark (a 1997 redraw, no layout); GA-5 Crest (one page, no layout); GA-5T Skylark Tremolo (one page, no layout); GA-8 Gibsonette (one page, no layout; one resistor has no value); GA-8T (one page, no layout); GA-9 (one page, no layout); GA-15 (one page, no layout); GA-20 (one page, no layout); GA-20T (one page, no layout; the sheet carries no model name); GA-25 (one page, no layout); GA-16T Viscount (one page, no layout); GA-18T Explorer (one page, no layout); GA-30 Invader, 1950s (one page, no layout); GA-30 Invader, 1960s (one page, no layout); GA-40, 1954 (one page, no layout); GA-40 Les Paul (one page, no layout); GA-40T Crestline (one page, no layout); GA-50 (one page, no layout; one cap has no value); GA-50T (one page, no layout); GA-55 Ranger (one page, no layout); GA-60 Hercules (one page, no layout; the limiter's trimmer has no value); GA-70 (one page, no layout); GA-77 Vanguard (one page, a redraw, no layout; three parts have no value); GA-1RT (one page, no layout; the reverb unit's drive leads aren't shown connected); GA-1RVT (one page, no layout; one resistor has no value); GA-2RVT (one page, no layout); GA-3RV (one page, no layout; a transistor reverb unit, not an amp); GA-4RE (one page, no layout; a tube echo unit, not an amp; one cap has no value); GA-15RVT Explorer (one page, no layout; the diodes have no type); GA-17RVT Scout (one page, no layout); GA-19RVT Falcon (one page, no layout; the sheet is titled "M-216 RVT"); GA-20RVT Minuteman (one page, no layout); GA-25RVT Hawk (one page, no layout; three resistor values are written over); GA-30RV Invader (one page, no layout); GA-30RVT Invader (one page, no layout); GA-35RVT Lancer (one page, no layout); GA-45RVT Les Paul (from the "power-amp" file, which is the whole amp; no layout. The "preamp" file is a different product, the solid-state Les Paul Preamp LP-1, done as its own entry); GA-46 (one page, no layout; the fuse has no value); GA-55RVT Ranger (one page, no layout); GA-75 Recording, 1950s (one page, no layout; one fuse has no value); GA-75 Recording, 1960s (one page, no layout); GA-77RET Vanguard (one page, no layout; a very low-resolution scan); GA-77RV Vanguard (two pages: a cover sheet and the schematic, no layout; one cap has no value); GA-77RVT Crestline (one page, no layout; the sheet is titled only "GA-77RVT"); GA-78 (one page, no layout; a stereo amp, some values smudged); GA-80 Vari-Tone (one page, no layout; a very low-resolution scan, the Vari-Tone's five caps have no readable value); Les Paul Preamp LP-1 (from `GA-45rvt Les Paul [preamp].pdf`: one page, no layout; a transistor preamp, not part of the GA-45RVT); GA-78RV Maestro Stereo 30 (one page, no layout; the controls aren't named); GA-79 (one page, no layout; the GA-78's drawing with a new model number, one tremolo value smudged); GA-79RVT Multi-Purpose (one page, no layout; the controls aren't named). Still to do: the rest of the folder.
- Other folders, all to do: BR, Bass, EH, Guitar, Maestro, Medalist.

## Then, in order
The rest of Gibson, then everything else in Amps2–Amps9. (Weber's schematics are finished; its layouts are for later.)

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
- Pro "Woodie.pdf": third-party tracing (Jeff Bober), not a Fender drawing. It names no model, is marked "prob. errors in phase-inv./drvr!", and its rectifier winding is drawn with a grounded center tap, which would short B+.
- Deluxe 5B3 layout page: too low-resolution to trace.
- Marshall JMP 2199 JMP30 MasterLead, 2099 JMP100 Bass and 2195 JMP100 Bass: solid-state amps with no tubes.

## Known gaps in the formats (candidates for new symbols/fixtures)
- Rheostats (pot with wiper tied to an end) leave an "unconnected lug" validator warning.
- No fixture for a plug in a jack (speaker on a shorting jack), grommets, or board holes.
- Shared-cathode dual triodes (6SC7/6N7): use a placement `leads` override onto the one cathode pin.
- Tube-pin positions: a helper script that prints them would save time.
