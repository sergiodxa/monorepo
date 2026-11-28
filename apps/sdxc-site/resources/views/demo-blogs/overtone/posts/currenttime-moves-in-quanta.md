---
title: currentTime moves in steps of 128 frames
description: The audio clock is precise, not smooth.
kind: notes
date: "2026-02-19"
tags: [web-audio, latency]
---

Logged `context.currentTime` from `requestAnimationFrame` and saw it stand still for a frame, then jump. The audio clock advances once per [render quantum](/showcase/overtone/demo/glossary/render-quantum), so at 48 kHz it moves in steps of about 2.67 ms, and some browsers coarsen it further. It is the right clock for scheduling and the wrong one for animating a playhead. For that, `getOutputTimestamp()` pairs an audio time with a `performance.now()` time you can interpolate from.
