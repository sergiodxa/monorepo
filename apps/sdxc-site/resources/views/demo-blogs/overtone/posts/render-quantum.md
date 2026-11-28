---
title: Render quantum
description: The block of sample frames a browser's audio graph computes at once, 128 frames by default, and the unit every audio deadline is measured in.
kind: glossary
date: "2026-10-28"
tags: [audioworklet, latency]
---

The rendering thread pulls every node in the graph once per render quantum and hands the result to the output. An `AudioWorkletProcessor`'s `process()` is called once per quantum with buffers of that length, and `currentTime` advances by one quantum at a time.

At 48 kHz, 128 frames last about 2.67 ms, which is the budget the whole graph shares. See [the audio thread has no patience](/showcase/overtone/demo/articles/the-audio-thread-has-no-patience) for what that budget means in practice.
