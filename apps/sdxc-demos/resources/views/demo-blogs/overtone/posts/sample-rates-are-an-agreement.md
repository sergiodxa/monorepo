---
title: Sample rates are an agreement
description: Your file says 44.1 kHz, your interface runs at 48 kHz, and the AudioContext picks one. Knowing who resamples, and when, explains a whole class of odd bugs.
kind: articles
date: "2026-04-21"
tags: [web-audio, dsp]
---

Every piece of digital audio is a list of numbers and a promise about how fast to play them. The promise is the sample rate, and on a typical machine three parties hold one: the file, the `AudioContext`, and the hardware. When they disagree, somebody resamples.

## The context picks a rate

An `AudioContext` created without options runs at the output device's preferred rate, usually 44.1 or 48 kHz. You can ask for a specific one:

```ts {% title="context.ts" %}
let context = new AudioContext({ sampleRate: 48000 });
console.log(context.sampleRate); // 48000
```

If the device runs at a different rate, the browser resamples the whole graph's output on its way to the speaker. That costs a little CPU and a little latency, and it is usually fine.

## decodeAudioData resamples for you

`decodeAudioData` returns an `AudioBuffer` at the context's rate, not the file's. A 44.1 kHz WAV decoded in a 48 kHz context comes back with more samples than the file had. That is convenient for playback and surprising for analysis: an onset detector that counts samples in the decoded buffer is counting at the context's rate.

> [!TIP]
> When you need the file's own samples, decode in an `OfflineAudioContext` created at the file's rate, or read the file with a decoder that does not resample.

## Why it matters for DSP

A filter's coefficients depend on the sample rate. A biquad designed for 1 kHz at 44.1 kHz sits at a different frequency when the same coefficients run at 48 kHz. The built-in `BiquadFilterNode` recomputes for the context's rate; your own processor must read `sampleRate` in the worklet scope and do the same.
