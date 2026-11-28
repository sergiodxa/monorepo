---
title: dBFS
description: Decibels relative to full scale, the level of a digital signal measured against the loudest value it can hold, which is 0 dBFS.
kind: glossary
date: "2026-06-16"
tags: [dsp]
---

Web Audio samples are floats where full scale is ±1.0, so a sample's level in dBFS is `20 * log10(Math.abs(sample))`. Every real level is negative: -6 dBFS is about half the amplitude of full scale, and -60 dBFS is close to silence.

A meter usually shows the RMS level of a block rather than single samples, as in [the level meter tutorial](/showcase/overtone/demo/tutorials/level-meter-with-analysernode).
