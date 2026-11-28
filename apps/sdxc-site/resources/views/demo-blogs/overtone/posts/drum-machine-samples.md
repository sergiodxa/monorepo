---
title: "Build a drum machine: Loading and playing samples"
description: Part two. Fetch and decode a kit once, then fire a fresh one-shot source for every hit at the time the scheduler booked.
kind: tutorials
date: "2026-10-20"
tags: [web-audio]
series: Build a drum machine
part: 2
---

The scheduler from [part one](/showcase/overtone/demo/tutorials/drum-machine-scheduling) calls `play(step, at)` with a time on the audio clock. Now we make it play a kick, a snare and a hat.

## Step 1: Decode the kit once

Fetch each sample and decode it into an `AudioBuffer` before the first beat. Decoding is asynchronous and can take a moment for longer files, so do it all at startup.

```ts {% title="kit.ts" %}
export async function loadKit(context: AudioContext, urls: Record<string, string>) {
	let entries = await Promise.all(
		Object.entries(urls).map(async ([name, url]) => {
			let response = await fetch(url);
			let buffer = await context.decodeAudioData(await response.arrayBuffer());
			return [name, buffer] as const;
		}),
	);
	return Object.fromEntries(entries);
}
```

## Step 2: One source per hit

An `AudioBufferSourceNode` plays once and can never be started again. That sounds wasteful and is not: sources are cheap, and the buffer they read is shared. Create one for every hit.

```ts {% title="play.ts" %}
export function hit(context: AudioContext, buffer: AudioBuffer, at: number, gain = 1) {
	let source = new AudioBufferSourceNode(context, { buffer });
	let level = new GainNode(context, { gain });
	source.connect(level).connect(context.destination);
	source.start(at);
}
```

> [!TIP]
> Route every hit through one shared bus `GainNode` instead of straight to the destination, so a master volume and a compressor are one node each later.

## Step 3: A pattern

A pattern is an array per instrument with sixteen booleans. The scheduler's `play` reads the column for its step and fires every instrument that is on.

In [part three](/showcase/overtone/demo/tutorials/drum-machine-swing) we make it groove.
