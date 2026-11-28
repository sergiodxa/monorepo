---
title: Background audio processing using AudioWorklet
description: MDN's guide to writing a processor, from registerProcessor to parameters, with examples that run as written.
kind: links
date: "2026-07-08"
tags: [audioworklet, wasm]
url: https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Using_AudioWorklet
---

The guide I send people before they write their first processor. It covers module loading, the shape of `process()`, custom `AudioParam`s and messaging, in that order, which is the order you need them. Read it alongside [the audio thread has no patience](/showcase/overtone/demo/articles/the-audio-thread-has-no-patience) for what to avoid inside the loop.
