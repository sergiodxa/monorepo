---
title: Celebrate a milestone with confetti
description: Throw confetti out of a button once its action succeeds, or over the next page after a form redirects, in your own shapes and colors.
section:
    title: Interface
    order: 4.5
order: 11
lastUpdated: 2026-12-21
outcomes:
    - "How to burst confetti out of a button once the server confirms"
    - "How to celebrate on the page a form redirects to"
    - "How to draw your own shape with `defineShape`"
---

Someone finishes a course they spent weeks on, and the page answers with a gray "Saved".
[`@sdxc/confetti`](/pkg/confetti) gives that moment its due with one function. This guide
throws it from a button, then on the page that follows a form.

```bash
npm add @sdxc/confetti remix
```

Confetti shows above open dialogs, lets every click through, and stays away from visitors who
prefer reduced motion, so it never carries the message alone: keep the text that says it worked.

## Burst out of a button

Call `confetti()` once the server confirms, so a failed request stays quiet. `from` names the
element the pieces come out of:

```tsx {% title="resources/components/finish-lesson.tsx" %}
import type { Handle } from "remix/component";

import { confetti } from "@sdxc/confetti";
import { clientEntry, on } from "remix/component";

type FinishLessonProps = { action: string };

export const FinishLesson = clientEntry(
	import.meta.url,
	function FinishLesson(handle: Handle<FinishLessonProps>) {
		let done = false;

		return () => (
			<button
				type="button"
				disabled={done}
				mix={on("click", async (event) => {
					let button = event.currentTarget;
					let response = await fetch(handle.props.action, {
						method: "POST",
					});
					if (!response.ok) return;
					done = true;
					void handle.update();
					void confetti({ from: button });
				})}
			>
				{done ? "Lesson finished" : "Finish lesson"}
			</button>
		);
	},
);
```

Keep `event.currentTarget` in a variable before the `await`; the browser clears it after. Leave
`from` out and the confetti fills the page from both sides.

## Celebrate after a redirect

A form that posts and redirects leaves the button behind, so the next page celebrates. Flash a
value in the session when the action succeeds, and render `Confetti` when the page finds it:

```tsx {% title="resources/views/course.tsx" %}
import type { Handle } from "remix/component";

import { Confetti } from "@sdxc/confetti/ui";

export function CoursePage(handle: Handle<{ title: string; finished: boolean }>) {
	return () => (
		<main>
			<h1>{handle.props.title}</h1>
			{handle.props.finished && (
				<>
					<p>You finished the course.</p>
					<Confetti shapes="star" colors="gold" />
				</>
			)}
		</main>
	);
}
```

`finished` is what `ctx.session.get("finished")` answers. A flashed value lasts one request, so
a refresh shows the page without the burst.

This burst starts while the page is still loading, when other work can make it stutter. Add
`worker` to draw it in a worker, which keeps it smooth:

```tsx {% title="resources/views/course.tsx" %}
<Confetti worker shapes="star" colors="gold" />
```

If you send a content security policy, allow the worker with `worker-src 'self'`; where a browser
refuses it, the burst is drawn on the page instead.

The component's browser half is a client entry inside the package. Map its name to an import in
your browser entry:

```typescript {% title="bootstrap/browser.ts" %}
import { run } from "remix/component";

const PACKAGE_MODULES: Record<string, () => Promise<unknown>> = {
	"@sdxc/confetti/ui": () => import("@sdxc/confetti/ui"),
};

run({
	async loadModule(moduleUrl, exportName) {
		let load = PACKAGE_MODULES[moduleUrl];
		let module = load ? await load() : await import(moduleUrl);
		return Reflect.get(module as object, exportName);
	},
});
```

## Draw your own shape

`"rectangle"`, `"circle"`, `"heart"` and `"star"` go by name. For anything else, `defineShape`
types a function that draws one piece around `0, 0`; the canvas is already moved, turned and
colored for it:

```typescript {% title="resources/components/mortarboard.ts" %}
import { confetti, defineShape } from "@sdxc/confetti";

let mortarboard = defineShape((context, size) => {
	context.font = `${size * 2}px sans-serif`;
	context.textAlign = "center";
	context.textBaseline = "middle";
	context.fillText("🎓", 0, 0);
});

export function graduate(from: Element) {
	return confetti({ from, count: 30, shapes: [mortarboard, "circle"] });
}
```

`Confetti` takes the built-in names only, since a function stays in the browser. `count` goes up
to 1000 and throws a `RangeError` past it, which keeps a slow phone smooth.

## Where to go next

- [Build the interface with remix/component](/docs/building-remix-apps/interface-with-remix-ui)
  — client entries and mixins, which both halves of this guide use.
- [`@sdxc/confetti`](/pkg/confetti) — every option.
