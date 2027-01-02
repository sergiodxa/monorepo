---
title: a-rate and k-rate
description: How often an AudioParam's value is computed during a render quantum, once per sample frame (a-rate) or once per block (k-rate).
kind: glossary
date: "2026-03-30"
tags: [web-audio, synthesis]
---

An a-rate param can change smoothly within a block, which matters for audible modulation such as a gain envelope or an oscillator's frequency under vibrato. A k-rate param holds one value for the whole block, which is cheaper and enough for slow controls.

Some params let you choose through `automationRate`. In a worklet, a parameter's array holds 128 values when it is changing within the block and a single value when it is constant, so a processor must handle both lengths.
