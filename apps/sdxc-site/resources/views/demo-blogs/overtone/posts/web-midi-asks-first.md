---
title: Web MIDI asks before it lists devices
description: requestMIDIAccess is a permission prompt now, so ask from a button.
kind: notes
date: "2026-05-07"
tags: [midi]
---

`navigator.requestMIDIAccess()` used to hand over the device list silently unless you asked for SysEx. Recent Chrome versions prompt for every request, and the page must be a secure context. Calling it on load now shows a permission dialog before the reader knows why. I moved it behind a "Connect a controller" button that explains what happens next, and listen for `statechange` on the access object so devices plugged in later appear without a reload.
