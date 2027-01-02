---
title: A synthesizer is a graph you can draw
description: An oscillator, a filter and a gain wired in a line, with two envelopes moving their parameters. Everything else in subtractive synthesis is a variation on that drawing.
kind: articles
date: "2025-11-10"
tags: [synthesis, web-audio]
---

The first synthesizer I built in a browser was twenty lines long, and I still think it is the best introduction to the Web Audio API. A subtractive synth is a source rich in harmonics, a filter that removes some of them, and an amplifier that shapes the loudness over time. Each of those is one node.

## Wiring the voice

```ts {% title="voice.ts" %}
export function playNote(context: AudioContext, frequency: number, at: number) {
	let oscillator = new OscillatorNode(context, { type: "sawtooth", frequency });
	let filter = new BiquadFilterNode(context, { type: "lowpass", Q: 6 });
	let amp = new GainNode(context, { gain: 0 });

	oscillator.connect(filter).connect(amp).connect(context.destination);

	filter.frequency.setValueAtTime(200, at);
	filter.frequency.exponentialRampToValueAtTime(4000, at + 0.05);
	filter.frequency.exponentialRampToValueAtTime(600, at + 0.6);

	amp.gain.setValueAtTime(0, at);
	amp.gain.linearRampToValueAtTime(0.4, at + 0.01);
	amp.gain.setTargetAtTime(0, at + 0.3, 0.15);

	oscillator.start(at);
	oscillator.stop(at + 1.5);
}
```

## Envelopes are automation

There is no envelope node. An envelope is a schedule of values on an `AudioParam`, and the param's automation methods are expressive enough for the classic attack, decay, sustain and release shapes. The filter's sweep above is the "pluck" every synth preset list has.

> [!NOTE]
> `exponentialRampToValueAtTime` cannot reach zero, since an exponential curve never does. Ramp to a small value such as 0.0001, or use `setTargetAtTime`, whose curve approaches its target without needing to reach it.

## Variations

Two detuned oscillators into the same filter make it wider. An LFO is an oscillator connected to a param instead of to a speaker. A modulation matrix is more of the same wiring. Draw it on paper first, then type it; the code reads exactly like the drawing.
