---
title: Run Core ML models
description: Load a Core ML model the app ships or downloads, read its inputs and outputs, and run predictions with JSON inputs and typed outputs.
section:
    title: macOS APIs
    order: 4.85
group:
    title: Media and intelligence
    order: 6
order: 3
lastUpdated: 2026-12-07
outcomes:
    - "How to load a Core ML model from the app's public folder or a downloaded file"
    - "How to read a model's inputs, outputs and classifier labels to build its inputs"
    - "How to run predictions with numbers, text, arrays and images, and free the model"
---

`@sdxc/desktop/macos/ml` runs a Core ML model inside a Mac app, with inputs and outputs as JSON.
`load()` compiles a source model once per launch and answers a handle whose `predict()` reuses the
loaded model until you close it. This guide builds a notes app feature that sorts a note into a
folder with a text classifier the app ships.

```bash
npm add @sdxc/desktop @sdxc/result
```

The module needs nothing declared in `defineApp`. Put the model in the folder you pass to `build
--public`, and a relative path finds it there.

## Load a model

`load(path, options)` takes a compiled `.mlmodelc`, or an `.mlmodel` or `.mlpackage` it compiles
once per launch. A relative path names a file in the app's `--public` folder, and an absolute path
loads a model the app downloaded. `computeUnits` picks the hardware (`"all"`, `"cpuOnly"`,
`"cpuAndGPU"` or `"cpuAndNeuralEngine"`), `allowLowPrecisionGpu` trades a little precision for
speed, and `signal` gives up a slow compile:

```typescript {% title="app/initializers/classifier.ts" %}
import type { Model } from "@sdxc/desktop/macos/ml";

import * as ml from "@sdxc/desktop/macos/ml";
import { isFailure } from "@sdxc/result";

const CLASSIFIER: { loading?: Promise<Model | null> } = {};

export function folderClassifier(): Promise<Model | null> {
	CLASSIFIER.loading ??= ml
		.load("models/NoteFolder.mlmodelc", { computeUnits: "cpuAndNeuralEngine" })
		.then((loaded) => (isFailure(loaded) ? null : loaded.data));
	return CLASSIFIER.loading;
}
```

Loading once and keeping the handle saves the compile and load on every request.

## Read what the model takes

A `Model` carries its `path`, `inputs` and `outputs` (each a `FeatureDescription` with `name`,
`type`, `optional` and, for multi-arrays and images, `shape`, `dataType`, `width` and `height`), the
author's `metadata`, and `classifier` with its `labels` and output names, or `null` for a model that
is not a classifier. Show them on a settings page, or check them before you build inputs:

```typescript {% title="app/http/controllers/settings/model.ts" %}
import { createAction } from "remix/router";

import { folderClassifier } from "~/app/initializers/classifier";
import routes from "~/routes/web";

export default createAction(routes.settings.model, async () => {
	let model = await folderClassifier();
	if (model === null)
		return new Response("The model did not load.", { status: 503 });
	return Response.json({
		version: model.metadata.version,
		author: model.metadata.author,
		inputs: model.inputs.map((input) => `${input.name}: ${input.type}`),
		folders: model.classifier?.labels ?? [],
	});
});
```

## Run a prediction

`predict(inputs, { signal })` runs the model on inputs keyed by feature name. An input is a number,
a string, a (nested) number array or `{ shape, data }` for a multi-array, an image as base64 or
`{ path }`, or an object of numbers. The type parameter types the outputs, so you read them without
narrowing:

```typescript {% title="app/http/controllers/notes/suggest-folder.ts" %}
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { folderClassifier } from "~/app/initializers/classifier";
import routes from "~/routes/web";

export default createAction(routes.notes.suggestFolder, async (ctx) => {
	let body = String((await ctx.request.formData()).get("body") ?? "");
	let model = await folderClassifier();
	if (model === null) return Response.json({ folder: null });
	let prediction = await model.predict<{
		label: string;
		labelProbability: Record<string, number>;
	}>({ text: body }, { signal: ctx.request.signal });
	if (isFailure(prediction)) return Response.json({ folder: null });
	let confidence = prediction.data.labelProbability[prediction.data.label] ?? 0;
	return Response.json({ folder: confidence > 0.7 ? prediction.data.label : null });
});
```

An output is a number, a string, an object of class probabilities, an image as a base64 PNG, or a
multi-array as `{ shape, data }` with `data` a `Float32Array` in row-major order.

## Free the model

`close()` frees the model, and later predictions fail with `not-found`. A `Model` is also an
`AsyncDisposable`, so `await using` closes it when the scope ends, which suits a model used for one
batch:

```typescript {% title="app/services/score-images.ts" %}
import * as ml from "@sdxc/desktop/macos/ml";
import { isFailure, isSuccess } from "@sdxc/result";

export async function scoreImages(paths: string[], signal: AbortSignal) {
	let loaded = await ml.load("models/Aesthetics.mlpackage", { signal });
	if (isFailure(loaded)) return [];
	await using model = loaded.data;
	let scores: number[] = [];
	for (let path of paths) {
		let scored = await model.predict<{ score: number }>(
			{ image: { path } },
			{ signal },
		);
		scores.push(isSuccess(scored) ? scored.data.score : 0);
	}
	return scores;
}
```

## Failures

| Code        | Means for the caller                                                   |
| ----------- | ---------------------------------------------------------------------- |
| `not-found` | No model at the path, or a prediction on a model already closed        |
| `failed`    | The model will not compile or load                                     |
| `invalid`   | An input the model cannot take: a missing feature, wrong type or shape |
| `aborted`   | The signal aborted the load or the prediction                          |

## Pattern: Embed text with a multi-array model

A model that answers a vector reads as `{ shape, data }`; pass its input as a nested array and it
takes the model's shape.

```typescript {% title="app/services/vectorize.ts" %}
import type { MultiArray } from "@sdxc/desktop/macos/ml";

import * as ml from "@sdxc/desktop/macos/ml";
import { isFailure, success } from "@sdxc/result";

export async function vectorize(tokenIds: number[][], signal: AbortSignal) {
	let loaded = await ml.load("models/MiniEncoder.mlpackage", { signal });
	if (isFailure(loaded)) return loaded;
	await using model = loaded.data;
	let input = model.inputs.find((feature) => feature.type === "multiArray");
	let output = model.outputs.find((feature) => feature.type === "multiArray");
	if (input === undefined || output === undefined) return success([]);
	let predicted = await model.predict<Record<string, MultiArray>>(
		{ [input.name]: tokenIds },
		{ signal },
	);
	if (isFailure(predicted)) return predicted;
	let embedding = predicted.data[output.name];
	return success(embedding === undefined ? [] : Array.from(embedding.data));
}
```

## Pattern: Classify a dropped photo

Run an image classifier on a file the user dropped, and answer the top labels from the class
probabilities.

```typescript {% title="app/http/controllers/photos/classify.ts" %}
import * as ml from "@sdxc/desktop/macos/ml";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.photos.classify, async (ctx) => {
	let path = String((await ctx.request.formData()).get("path") ?? "");
	let loaded = await ml.load("models/PhotoKind.mlmodelc");
	if (isFailure(loaded)) return new Response(loaded.error.code, { status: 503 });
	await using model = loaded.data;
	let imageInput =
		model.inputs.find((feature) => feature.type === "image")?.name ?? "image";
	let probabilities = model.classifier?.probabilitiesFeature ?? "classLabelProbs";
	let predicted = await model.predict<Record<string, Record<string, number>>>(
		{ [imageInput]: { path } },
		{ signal: ctx.request.signal },
	);
	if (isFailure(predicted))
		return new Response(predicted.error.code, { status: 400 });
	let top = Object.entries(predicted.data[probabilities] ?? {})
		.sort(([, a], [, b]) => b - a)
		.slice(0, 3);
	return Response.json(top.map(([label, confidence]) => ({ label, confidence })));
});
```

## Where to go next

[Vision](/pkg/desktop/guides/macos/vision) classifies and reads images with Apple's built-in models, and
[Language](/pkg/desktop/guides/macos/language) embeds text with no model to ship. [Ship your app](/pkg/desktop/guides/ship-your-app)
covers the `--public` folder.
