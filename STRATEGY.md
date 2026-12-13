# Tideledger — design strategy

## Cover-first

The first screenshot decides whether anyone looks closer, so the cover pose is
composed as a poster, not a menu: a giant TIDELEDGER title over a dawn scene, the
angler mid-fight with a bent rod, a big Golden Koi leaping on the line with splash,
the gold sweet-spot ring visible in the water, and the counted HUD (casts left,
fish, kg, coins, species x/18) along the bottom. The right panel is already
populated — spot and bait tabs, shop, and a collection log with real entries — so
the cover shows water, line, fish, counted catch, and log all at once. Type is
large throughout (key numbers 28px+) so it survives being squeezed to 768×480.

The other three poses each sell one system: `play` shows the tension bar in the
red with a surge warning at noon; `return` shows the golden-hour legendary catch
card with its NEW SPECIES stamp; `end` shows the dusk grade, totals, best fish,
and the 18-slot species grid. Poses are frozen deterministic states
(`?shot=start|play|return|end&seed=N`) so screenshots never depend on animation
timing, while the ambient scene (sparkles, shadows, reeds) keeps moving.

## Countable content

Everything in the title is literally in the game and visible on screen:
18 species, 4 spots, 3 baits, 14 casts. The HUD counts casts left, fish caught,
total kg, coins, and species logged at all times; the log lists all 18 species
with count and best weight, or `???` plus a spot hint for the uncaught. Numbers
in the poses match their logs (cover: 11 fish across 7 species, 12.4 kg,
186 coins, 9/14 casts left).

## Mechanics that interlock

- **Spot × bait × depth × ring** all weight the species roll, so choices matter:
  commons cluster in the shallows on bread; legendaries want the Deep Channel,
  glow lures, deep casts, ring landings, and dusk.
- **The economy loops**: fish fill a basket, selling funds bait and line
  upgrades, better bait and line unlock rarer, heavier fish. The Deep Channel
  gate (6 species or 150 coins) gives the mid-day a goal.
- **Three timing skills** per cast: power-meter release for the ring, reaction
  on the bite `!`, and tension management against warned surges. Each can fail
  differently (scared, slipped, snapped, ran deep), and every failure still
  spends the cast — the day is finite, which is the pressure.
- **Time of day is the clock**: each cast advances dawn → noon → golden → dusk
  in sky, sun, and water color, and legendaries bite better after golden hour,
  so the last casts feel different from the first.

## Honest scope notes

Vanilla JS/HTML/CSS, classic scripts, no external assets, fully offline; sound
is synthesized WebAudio. The scene is one fixed 1280×800 stage scaled to fit.
Fish are drawn from per-species color/pattern/shape data rather than sprites.
The seeded RNG (mulberry32, seed shown on screen) makes any day replayable.
No scores, rankings, or playtest results are claimed here — the game is the
evidence.

Validation: 4 deterministic screenshots rendered headless at 1280x800 (start/play/return/end, seed 7), each under 256 KiB; MAKEFUN_OUTPUT_DIR dossier build verified locally before submission.
