---
title: "Build a drum machine: Scheduling ahead of time"
description: Part one. A timer on the main thread is late by design, so we let it book notes a little in the future on the audio clock, which never is.
kind: tutorials
date: "2026-10-06"
tags: [web-audio, latency]
series: Build a drum machine
part: 1
---

In this series we build a sixteen-step drum machine that keeps perfect time in a browser tab, even while the page is busy. Part one is the part most drum machines on the web get wrong: the clock.

You need a page with a Start button and nothing else. Everything here runs in any current browser.

## Step 1: Do not play notes from a timer

The obvious version calls `setInterval` every sixteenth note and plays a sound inside the callback. It drifts, because the main thread runs the callback whenever it gets around to it. A layout or a garbage collection pause makes a note late, and the ear hears it.

## Step 2: Book notes ahead on the audio clock

Instead, wake up often, look a short window into the future, and schedule every step that falls inside it at its exact time on `context.currentTime`.

```ts {% title="scheduler.ts" %}
const LOOKAHEAD = 0.1;
const TICK_MS = 25;

export function startScheduler(
	context: AudioContext,
	bpm: number,
	play: (step: number, at: number) => void,
) {
	let sixteenth = 60 / bpm / 4;
	let step = 0;
	let next = context.currentTime + 0.05;

	let timer = setInterval(() => {
		while (next < context.currentTime + LOOKAHEAD) {
			play(step, next);
			next += sixteenth;
			step = (step + 1) % 16;
		}
	}, TICK_MS);

	return () => clearInterval(timer);
}
```

The timer can be late by up to the lookahead window, 100 ms here, before a note is missed. The notes themselves are always on time, because the audio thread plays them.

> [!NOTE]
> A longer lookahead survives a busier page but makes tempo changes and mutes slower to take effect. 100 ms is a comfortable middle.

## Step 3: Start the context from the button

The context starts [suspended](/showcase/overtone/demo/notes/every-context-starts-suspended) until the reader interacts with the page, so create or resume it in the click handler.

```ts {% title="main.ts" %}
let context = new AudioContext();

document.querySelector("#start")?.addEventListener("click", async () => {
	await context.resume();
	startScheduler(context, 112, (step, at) => console.log(step, at));
});
```

In [part two](/showcase/overtone/demo/tutorials/drum-machine-samples) we replace that log with real drum samples.
