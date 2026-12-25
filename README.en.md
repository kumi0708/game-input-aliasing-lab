[日本語](README.md) | **English**

# FOLDWING — Flap too fast, and you slow down

This sky looks at your wings only 60 times a second. Go past 30 flaps and it starts to miscount. FOLDWING is a pixel-art action game about an origami hummingbird, and its one rule is aliasing: the reason a turbo controller can fire so fast that the game thinks it is slow.

### ▶ [Play in your browser](https://kumi0708.github.io/game-input-aliasing-lab/)

[![Title screen](docs/images/hero-en.png)](https://kumi0708.github.io/game-input-aliasing-lab/)

| [Play](https://kumi0708.github.io/game-input-aliasing-lab/) | [Lab](https://kumi0708.github.io/game-input-aliasing-lab/#/lab) |
|---|---|
| Three stages, one button | Turbo pad, your mashing, paper graph, fan, sound and gravity |

The page follows your browser language. You can switch it at the top right.

## Past 30, the world folds back

![Breaking a paper screen with folded wings](docs/images/shoji.gif)

The graph at the top right shows your current flapping. In the scroll below it, the upper track is your real flapping and the lower track is what the game counted.

- **Front (blue, up to 30)**: flap faster and you rise.
- **Back (red, above 30)**: flap faster and you sink.
- Only wings that really beat more than 30 times a second can break a paper screen. Slower wings crumple.

![Front-side wings crumple against the screen](docs/images/blocked.gif)

## Stages

| 1 Origami Morning | 2 Filter-Paper Maples | 3 Forty-Frame Night |
|---|---|---|
| ![Morning](docs/images/stage1-en.png) | ![Maples](docs/images/stage2-en.png) | ![Night](docs/images/stage3-en.png) |
| Learn to fold | Inside the filter paper, flaps above 30 vanish | Some skies count only 40 times a second |

When you finish, you see how often you flapped, how many flaps were counted, and the path you flew.

![Result screen](docs/images/clear-en.png)

## Controls

| Action | Keyboard | Mouse / touch |
|---|---|---|
| Flap faster | Hold Space, ↑, A or Z | Press and hold anywhere |
| Flap slower | Let go | Let go |
| Restart / pause | R / P or Esc | Buttons at the top right |

The dotted line is your path if you keep doing what you are doing. The faint one is your path if you do the opposite.

## How it works

### 1. Why 40 presses become 20

![20 and 40 presses per second both read as 20](docs/images/fig-sample-en.svg)

A console looks at the button only at fixed instants. Whatever happens in between goes unseen. Read 40 presses per second at 60 reads per second, and ON and OFF alternate at the same rate as they do for 20 presses. At 60 presses every read lands on the same state, so the button never seems to be pressed again.

![The count folds back at 30](docs/images/fig-fold-en.svg)

Folding starts at half the read rate, which is called the Nyquist frequency.

```js
export const fold = (f, fs) => Math.abs(f - fs * Math.round(f / fs));
```

| 30 → 30 | 50 → 10 | 60 → 0 |
|---|---|---|
| ![30 presses per second](docs/images/lab-pad-30.png) | ![50 presses per second](docs/images/lab-pad-50.png) | ![60 presses per second](docs/images/lab-pad-60.png) |

Code: [`core.mjs`](docs/js/core.mjs) (`fold`), [`pad.mjs`](docs/js/pad.mjs), [`lab.mjs`](docs/js/lab.mjs) (`padLab`)

### 2. The game really counts; it does not use the formula

![What happens in one frame](docs/images/fig-loop-en.svg)

The formula above does not decide how high the bird flies. The game builds the ON/OFF wave of the wings, looks at it only at the read instants, and counts how often OFF turns into ON. The folding comes out by itself.

```js
while (p.next < 1) {                       // every read that falls within this 1/60 s
  const at = from + d * p.next, on = filter && rate > fs / 2 ? 0 : level(at);
  if (on && !p.on) n++;                    // OFF→ON counts as one flap
  p.on = on; p.next += FPS / fs;
}
```

The tests check that this count matches the formula at 40, 60 and 120 reads per second.

Code: [`core.mjs`](docs/js/core.mjs) (`sample`, `fly`)

### 3. Folding turns the controls upside down

![Two rates hold the same height, with opposite controls](docs/images/fig-control-en.svg)

Each counted flap pushes the bird up. Fifteen counted flaps balance gravity, and two real rates are counted as 15: 15 itself, and 45.

Around 45, holding the button lowers the count, so you sink. Getting from front to back always takes you through 30, which gives you a short lift. The gaps between pillars and screens are spaced with that lift in mind.

Forward speed depends on your real flapping, so the back side is also the faster way to the goal.

Code: [`core.mjs`](docs/js/core.mjs) (`fly`, `speed`), [`levels.mjs`](docs/js/levels.mjs)

### 4. A new sky moves the fold

![45 flaps counted differently in each sky](docs/images/fig-zones-en.svg)

| Filter paper removes the fast part | A 40-read sky has more folds |
|---|---|
| ![Flaps above 30 vanish inside the filter paper](docs/images/filter.gif) | ![In the 40-read sky, 55 looks like 15](docs/images/forty.gif) |

- **Filter paper** plays the part of an anti-aliasing filter. Flaps above 30 disappear instead of folding back.
- **The 40-read sky** folds at 20 and again at 40. Fifty-five flaps fold twice and count as 15, so the controls work the normal way again.
- **The 120-read sky** does not fold at all up to 60. Hold on and you keep climbing.

![In the 120-read sky you can climb as high as you like](docs/images/dawn.gif)

The graph is refolded every frame, so you can watch the paper strip change shape as you cross a border.

Code: [`gauge.mjs`](docs/js/gauge.mjs), [`tape.mjs`](docs/js/tape.mjs), [`view.mjs`](docs/js/view.mjs) (`zones`)

### 5. Fold the number line and lookalikes meet

![Folding a number line in the lab](docs/images/lab-fold.gif)

Take a strip numbered 0 to 120 and fold it back and forth every 30. The numbers 20, 40, 80 and 100 end up at the same height, and 60 reads per second cannot tell them apart. The yellow dots were actually sampled and counted.

Code: [`pad.mjs`](docs/js/pad.mjs) (`twins`), [`lab.mjs`](docs/js/lab.mjs) (`foldLab`)

### 6. Two fixes: look more often, or keep a counter

| 120 reads per second: 40 → 40 | A press counter: 50 → 50 |
|---|---|
| ![Reading 120 times per second](docs/images/lab-pad-120.png) | ![Reading a press counter](docs/images/lab-pad-saved.png) |

Reading more often moves the fold higher. The other fix is to let a chip or a routine count the presses as they happen. Then the total is right even if you read it only 60 times a second.

![Signal and reads, 14 times slower](docs/images/lab-pad.gif)

In "Your mashing", a booster multiplies the speed of your own finger.

![The bird sinks once your boosted mashing passes 30](docs/images/lab-mash.png)

Code: [`pad.mjs`](docs/js/pad.mjs) (`count`), [`lab.mjs`](docs/js/lab.mjs) (`mashLab`)

### 7. The fan that stands still

![A fan at 20 turns per second filmed at 60 fps](docs/images/fig-fan-en.svg)

Film a fan spinning 20 times a second at 60 fps and it advances 120° per frame. With three blades, that is exactly where the next blade was. Slow it to 18.5 turns and it seems to run backwards.

| 20 turns: frozen | 18.5 turns: backwards |
|---|---|
| ![A fan that looks frozen](docs/images/lab-fan.png) | ![A fan that seems to turn backwards](docs/images/lab-fan-back.gif) |

The same thing happens inside the game. The bird's wings are drawn as they were at the last read, and each pinwheel turns by one blade per flap. On the back side both appear to move in reverse, and at 60 they stop.

Code: [`lab.mjs`](docs/js/lab.mjs) (`fanLab`), [`art.mjs`](docs/js/art.mjs) (`bird`, `pinwheel`)

### 8. Sound and gravitational waves: filter before you record

![The anti-aliasing filter goes before sampling](docs/images/fig-filter-en.svg)

| A rising tone | A signal modelled on merging stars |
|---|---|
| ![Above 4,000 Hz the tone starts to fall](docs/images/lab-rise.png) | ![High noise folds down next to the signal](docs/images/lab-merge.png) |

Time runs across and pitch runs up. At 8,000 samples per second the fold sits at 4,000 Hz, so a tone that only ever rises starts to fall halfway through. In the lab you can listen to all three versions.

The same can happen when a gravitational-wave detector turns its electrical signal into digital data. Once noise has folded back, it cannot be told from the real signal. That is why the high part is removed before recording.

The signals in the lab are computed examples, not observed data. The windowed-sinc filter and the FFT behind the pictures are both written from scratch.

Code: [`dsp.mjs`](docs/js/dsp.mjs), [`lab.mjs`](docs/js/lab.mjs) (`waveLab`)

### 9. A program proves every stage can be finished

![Automatic flights: blue is front, red is back](docs/images/routes.png)

A beam search tries "hold" and "let go" every five frames and keeps the promising states. Stages 1 to 3 run from top to bottom. Light blue marks filter paper, violet the 40-read sky and yellow the 120-read sky.

- Every stage can be finished with all five stars and no crumples.
- **With flapping capped at 30, the same search finds no way through.**
- The dotted path matches the real flight exactly.

The recorded inputs also play behind the title screen. `tools/bot.mjs` flies each stage 30 times with a reaction delay of 0.15 seconds, which helped find the spots that were too hard.

Code: [`solve.mjs`](tools/solve.mjs), [`bot.mjs`](tools/bot.mjs), [`test/`](test)

### 10. Paper and sound, folded from code

![Four stages of drawing: background, roadside origami, pillars and screens, bird and path](docs/images/layers.png)

![Wing shapes, origami, pillars, screens and a star](docs/images/sprites.png)

- **Torn paper**: random numbers roughen the top edge of each sheet, and every sheet gets white fibres and a shadow.
- **Japanese patterns**: waves, hemp leaves, arrow feathers, scales and checks are computed from coordinates.
- **Origami**: polygons are filled row by row, with a different brightness for each face.
- **Colour steps**: a 4×4 dot pattern (dithering) blends one shade into the next.
- **Wing sound**: it plays once per counted flap, while a low hum follows your real speed. On the back side the hum climbs and the wingbeats thin out.

The game loads no image or audio files.

Code: [`art.mjs`](docs/js/art.mjs), [`view.mjs`](docs/js/view.mjs), [`audio.mjs`](docs/js/audio.mjs)

## Files

| Path | Role |
|---|---|
| `docs/js/core.mjs` | Reading the wings, flight physics |
| `docs/js/levels.mjs`, `demo.mjs` | Stages, recorded clears |
| `docs/js/view.mjs`, `art.mjs` | Drawing and pixel art |
| `docs/js/gauge.mjs`, `tape.mjs` | Folding graph, signal scroll |
| `docs/js/game.mjs`, `audio.mjs` | Game flow, input, sound |
| `docs/js/lab.mjs`, `pad.mjs`, `dsp.mjs` | Lab |
| `tools/` | Solver, difficulty bot, diagram and image export |

## Run it locally

```bash
python3 -m http.server 8000 --directory docs
```

Open <http://localhost:8000>. There is no build step and nothing to install.

```bash
npm test
```

After changing a stage, run `node tools/solve.mjs` to record new inputs. `node tools/diagrams.mjs` exports the diagrams and `node tools/capture.mjs` the screenshots (the latter needs `playwright-core`, Chrome and Pillow).

---

All of this assumes 60 input checks per second and periodic presses with equal ON and OFF time. The real limit differs from game to game. Characters, stages and sounds are original.
