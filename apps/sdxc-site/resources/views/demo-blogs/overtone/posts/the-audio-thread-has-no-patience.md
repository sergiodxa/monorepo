---
title: The audio thread has no patience
description: A browser renders sound 128 frames at a time, and every block has a deadline under three milliseconds. Most glitches are code that forgot it was on that clock.
kind: articles
date: "2026-11-18"
tags: [audioworklet, latency, dsp, wasm]
featured: true
---

Every sound a web page makes is computed in small blocks on a thread that never waits. The browser asks your graph for the next [render quantum](/showcase/overtone/demo/glossary/render-quantum), 128 sample frames by default, and it needs the answer before the sound card runs out of the last one. At 48 kHz that is 2.67 milliseconds. Miss it once and the listener hears a click. Miss it often and the whole page sounds like a scratched record.

Nothing else in a browser works like this. A slow frame of animation is a little stutter that the eye forgives. A late block of audio is a hole in the sound, and the ear forgives nothing. After four years of building instruments that run in a tab, I think almost every audio glitch I have chased came from code that forgot which clock it was on.

This is how I think about the audio thread now, and the handful of rules that keep it fed.

## Two threads, two clocks

A page that plays sound has at least two threads that matter. The main thread runs your application: events, layout, the DOM, your framework. The rendering thread runs the audio graph: it pulls every node in turn and writes samples into a buffer the operating system plays.

The two clocks are not the same. The main thread's time is `performance.now()`, and it is allowed to be late; a long task simply delays the next one. The audio thread's time is the context's `currentTime`, and it is never late, because it is measured in samples the hardware has already consumed.

```ts {% title="clocks.ts" %}
let context = new AudioContext();

// Wall-clock time on the main thread, in milliseconds.
let wall = performance.now();

// Audio time, in seconds, advanced by the rendering thread one quantum at a time.
let audio = context.currentTime;
```

The built-in nodes, such as oscillators, filters, gains and convolvers, run entirely on the rendering thread in native code. They are fast and they do not allocate per block, which is why a graph built only from them almost never glitches. Trouble starts when your own code joins the audio thread.

## What an AudioWorklet asks of you

An `AudioWorkletProcessor` is your code on the rendering thread. Its `process()` method is called once per render quantum with input and output buffers, and it has the same deadline as everything else in the graph.

```js {% title="gain-processor.js" %}
class GainProcessor extends AudioWorkletProcessor {
	static get parameterDescriptors() {
		return [{ name: "gain", defaultValue: 1, minValue: 0, maxValue: 1 }];
	}

	process(inputs, outputs, parameters) {
		let input = inputs[0];
		let output = outputs[0];
		let gain = parameters.gain;
		for (let channel = 0; channel < output.length; channel++) {
			let source = input[channel];
			let target = output[channel];
			if (!source) continue;
			for (let i = 0; i < target.length; i++) {
				target[i] = source[i] * (gain.length > 1 ? gain[i] : gain[0]);
			}
		}
		return true;
	}
}

registerProcessor("gain-processor", GainProcessor);
```

That processor is safe because of what it does not do: it reads, multiplies and writes into buffers that already exist. Three habits break that safety, and they are worth naming one by one.

### Allocating in process()

Every `new Float32Array()`, every array literal and every closure created inside `process()` is garbage that the collector will have to sweep. Collection pauses are short on a fast machine and unpredictable everywhere, and one landing in the middle of a block costs the block. Allocate every buffer you need in the constructor and reuse it.

### Posting messages in a hot loop

`this.port.postMessage()` serialises its argument and hands it to another thread. It is the right tool for occasional events, such as "the sample finished" or "the meter crossed -6 dB". It is the wrong tool for streaming data every quantum, because each call allocates and the receiving side may fall behind.

### Waiting for anything

The audio thread may not block. No synchronous storage, no busy loop waiting for a flag the main thread sets, nothing that depends on another thread being quick. If the data is not there yet, output silence for this block and try again on the next.

> [!WARNING]
> A glitch rarely shows up on the machine you develop on. Test on the slowest laptop you can find, with a second tab playing video, before you trust a processor.

## Sharing memory instead of sending messages

When the main thread and a processor need to exchange a steady stream of samples, such as a recording, a visualiser, or audio decoded in WebAssembly, the answer is a ring buffer in a `SharedArrayBuffer`. Both threads see the same memory. The writer advances one index, the reader advances another, and neither ever waits for the other.

```ts {% title="ring-buffer.ts" %}
export function createRing(frames: number) {
	let storage = new SharedArrayBuffer(frames * Float32Array.BYTES_PER_ELEMENT);
	let indices = new SharedArrayBuffer(2 * Int32Array.BYTES_PER_ELEMENT);
	return { samples: new Float32Array(storage), heads: new Int32Array(indices) };
}

export function available(heads: Int32Array, size: number): number {
	let write = Atomics.load(heads, 0);
	let read = Atomics.load(heads, 1);
	return (write - read + size) % size;
}
```

The processor reads with `Atomics.load` and writes its new read index with `Atomics.store`; the main thread does the same for the write index. When the ring is empty the processor outputs zeros for that quantum, which is a quieter failure than a missed deadline.

`SharedArrayBuffer` is only available on a page that is cross-origin isolated, which means serving two headers on the document:

```text {% title="_headers" %}
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

> [!NOTE]
> `require-corp` blocks any cross-origin resource that does not opt in with its own header, including images and scripts from a CDN. `credentialless` is a gentler value where browsers support it; check what your page loads before switching.

## Where WebAssembly fits

DSP written in Rust or C++ and compiled to WebAssembly runs well inside a worklet, and for heavy work such as physical models, large convolutions or a full synth voice it is often the only way to stay inside the budget. The same rules apply to it, and they are easier to break by accident:

- Grow the module's memory once at startup. A `memory.grow` during `process()` is an allocation like any other.
- Copy samples between JavaScript and WebAssembly memory with `Float32Array.set` over views you created in the constructor, never with a fresh view per block.
- Keep the boundary narrow. One call per quantum into a `render(frames)` export is cheaper than one call per sample.
- Ship the compiled module to the worklet through `processorOptions` or a message once, and instantiate it there.

## Measuring how close you are

The best number to watch is how long `process()` takes compared to the quantum. Inside the worklet, `currentFrame` and `sampleRate` give you the quantum's length; the time spent is harder to read, because high-resolution timers are not exposed in every worklet scope. What I do instead is count underruns from the outside: Chrome's `chrome://media-internals` and Firefox's profiler both show audio thread callbacks that ran late, and a test page that loads the processor ten times over finds the cliff quickly.

> [!TIP]
> Halve your budget on purpose. If a processor fits in 1.3 ms on your machine, it has a chance on the machines your listeners actually own.

## The rules, short

The audio thread is a real-time system living inside a browser that is not one. It is generous as long as you meet it on its own terms:

1. Prefer built-in nodes; they are native and they do not allocate.
2. In a worklet, allocate in the constructor and never in `process()`.
3. Send events with `postMessage`, and stream data through shared memory.
4. Never wait. When data is late, output silence and catch up.
5. Test on a slow machine with something else playing.

None of this is exotic. It is the same discipline every plugin developer learns on the desktop, and the browser now gives us the same tools. The only thing it cannot give us is patience, because the sound card has none.
