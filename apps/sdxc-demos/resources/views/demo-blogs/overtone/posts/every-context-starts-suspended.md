---
title: Every AudioContext starts suspended now
description: Create it whenever you like; resume it inside a click.
kind: notes
date: "2026-11-24"
tags: [web-audio]
---

Every current browser creates an `AudioContext` in the `"suspended"` state unless the page has already had a user gesture. Nothing plays, no error is thrown, and `currentTime` sits at zero. The fix is one line in the first click handler: `await context.resume()`. I now create the context at load, so the graph is ready, and resume it from whatever button the reader presses first. Listen for `statechange` if the UI needs to show it.
