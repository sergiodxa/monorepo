---
title: "Build a drum machine: Swing and accents"
description: Part three. Push every second sixteenth a little late and give some hits more weight, and a stiff loop starts to feel played.
kind: tutorials
date: "2026-11-03"
tags: [web-audio, synthesis]
series: Build a drum machine
part: 3
---

The machine from [part two](/showcase/overtone/demo/tutorials/drum-machine-samples) keeps perfect time, which is exactly why it sounds stiff. Drummers do not play on the grid. Two small changes get us most of the way.

## Step 1: Delay the off-beats

Swing delays every second sixteenth by a fraction of a step. At 0 it is straight; around 0.33 it is a triplet shuffle. Because the scheduler books notes ahead, swing is a change to the time we pass, not to the clock.

```ts {% title="swing.ts" %}
export function swung(step: number, at: number, sixteenth: number, amount: number) {
	return step % 2 === 1 ? at + sixteenth * amount : at;
}
```

## Step 2: Accents

Store a velocity per step instead of a boolean, and pass it to the hit's gain. Velocities between 0.6 and 1 are enough to hear the difference between a ghost note and a backbeat.

> [!WARNING]
> Gain is not loudness. A velocity of 0.5 is about 6 dB quieter, which sounds more than half as loud. If accents feel too subtle, map velocity through a curve such as `v * v` before using it as gain.

## Step 3: Keep it in the scheduler

Both changes live in the `play` callback, so the timing logic from part one stays untouched. That is the payoff of booking notes ahead: everything musical is a function of the step and its time.
