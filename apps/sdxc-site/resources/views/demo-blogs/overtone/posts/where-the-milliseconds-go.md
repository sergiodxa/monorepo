---
title: Where the milliseconds go between a key and a sound
description: "Press a key on a MIDI controller and hear a note: the delay between the two is a chain of buffers, and the browser exposes almost every link of it."
kind: articles
date: "2026-09-02"
tags: [latency, web-audio, midi]
---

A musician notices about ten milliseconds of delay between pressing a key and hearing the note. Below that, an instrument feels immediate; above twenty, it feels like playing through a wall. A browser can land on either side, and which side depends on choices you make when you create the context.

## The chain

The delay a player hears is a sum. The controller sends a MIDI message over USB. The browser delivers it to your page as a `midimessage` event on the main thread, behind whatever else that thread is doing. Your handler schedules a note on the [audio clock](/showcase/overtone/demo/notes/currenttime-moves-in-quanta). The rendering thread computes it in the next render quantum, and the result waits in the output buffer until the hardware plays it.

## What the context tells you

Two properties put numbers on the last links of the chain.

```ts {% title="latency.ts" %}
let context = new AudioContext({ latencyHint: "interactive" });

let processing = context.baseLatency; // seconds spent in the browser's own buffers
let output = context.outputLatency; // seconds from the browser to the speaker
```

`latencyHint` accepts `"interactive"`, `"balanced"`, `"playback"`, or a number of seconds. `"interactive"` asks for the smallest buffers the platform can run without glitching; `"playback"` trades latency for stability and battery, which is right for a music player and wrong for an instrument.

> [!NOTE]
> `outputLatency` can read as 0 until audio has been running for a moment, and some platforms report an estimate. Read it after playback starts, not at construction.

## Shortening the main-thread link

The link you control most is the time between the MIDI event and the call that schedules the note. Keep the handler small: look up the voice, call `start()`, return. Rendering a keyboard on screen, logging and analytics can all happen on the next animation frame.

## Bluetooth is the long pole

Wireless headphones add 100 to 300 milliseconds of their own, far more than everything above combined, and `outputLatency` usually reports it. An instrument page should read it and warn the player, because no amount of tuning on our side wins that time back.
