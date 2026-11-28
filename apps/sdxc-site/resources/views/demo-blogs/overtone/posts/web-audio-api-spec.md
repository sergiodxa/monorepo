---
title: The Web Audio API specification
description: The W3C spec reads better than its length suggests. The processing model section explains every glitch I have ever debugged.
kind: links
date: "2026-11-11"
tags: [web-audio]
url: https://www.w3.org/TR/webaudio/
---

I keep this open in a pinned tab. Skip to the rendering loop in the processing model: it describes exactly when nodes are pulled, when automation is computed and when messages from the main thread are applied, which turns "why is this late by one block" from a mystery into a lookup.
