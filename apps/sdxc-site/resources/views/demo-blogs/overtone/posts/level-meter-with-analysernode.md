---
title: Draw a level meter with AnalyserNode
description: Read the signal's samples once per frame, turn them into an RMS level in dBFS, and draw a bar that behaves like the meters on a mixing desk.
kind: tutorials
date: "2026-06-15"
tags: [web-audio, dsp]
---

An `AnalyserNode` lets the main thread look at the audio passing through it without changing it. With a few lines of maths it becomes a level meter.

## Step 1: Tap the signal

Insert the analyser anywhere in the graph; it passes audio through unchanged.

```ts {% title="meter.ts" %}
let analyser = new AnalyserNode(context, { fftSize: 2048 });
source.connect(analyser).connect(context.destination);
let samples = new Float32Array(analyser.fftSize);
```

## Step 2: Measure RMS in dBFS

Once per animation frame, copy the latest samples and compute their root mean square. Convert it to [dBFS](/showcase/overtone/demo/glossary/dbfs), where 0 is the loudest a digital signal can be.

```ts {% title="meter.ts" %}
function level(): number {
	analyser.getFloatTimeDomainData(samples);
	let sum = 0;
	for (let sample of samples) sum += sample * sample;
	let rms = Math.sqrt(sum / samples.length);
	return 20 * Math.log10(Math.max(rms, 1e-8));
}
```

## Step 3: Draw it like a meter

Map -60 dBFS to an empty bar and 0 to a full one. Let the bar rise instantly and fall slowly, about 20 dB per second, so peaks stay readable.

> [!NOTE]
> Allocate the sample array once, as above, and reuse it every frame. A meter that allocates on every frame is a meter that eventually stutters.
