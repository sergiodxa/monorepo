---
title: Anchor a ramp with setValueAtTime first
description: A ramp starts from the last scheduled event, not from now.
kind: notes
date: "2026-08-12"
tags: [web-audio, synthesis]
---

Spent an evening on a filter sweep that jumped instead of gliding. `linearRampToValueAtTime` ramps from the previous automation event on that param, and my previous event was from a note played seconds earlier. Calling `param.setValueAtTime(param.value, context.currentTime)` right before the ramp pins its start to now. When a new note can interrupt an old one, call `cancelScheduledValues(now)` first, then anchor, then ramp.
