# @sdxc/confetti

Confetti for the browser: a full-page burst or one from an element, with custom shapes and colors and a `remix/component`.

## Installation

```sh
npm add @sdxc/confetti
```

The `@sdxc/confetti/ui` entry point needs [`@remix-run/component`](https://www.npmjs.com/package/@remix-run/component), an optional peer.

## Usage

### Fill the page

```typescript
import { confetti } from "@sdxc/confetti";

confetti();
```

Pieces fly above everything, open dialogs included, and clicks pass through them. Visitors who prefer reduced motion see none.

### Burst out of an element

```typescript
button.addEventListener("click", () => {
	confetti({ from: button });
});
```

`from` also takes a point in the viewport, such as `{ x: event.clientX, y: event.clientY }`.

### Choose shapes and colors

```typescript
confetti({ shapes: "heart", colors: "hotpink" });
confetti({ shapes: ["star", "circle"], colors: ["#ff5f5b", "oklch(0.83 0.17 85)"] });
```

### Celebrate on a server-rendered page

```tsx
import { Confetti } from "@sdxc/confetti/ui";

<Confetti shapes="star" />;
```

### Stay smooth on a busy page

The same function, drawn in a worker, keeps moving while the page works.

```typescript
import { confetti, preload } from "@sdxc/confetti/worker";

preload();
confetti();
```

## API

### `confetti(options?: ConfettiOptions): Promise<void>`

Throws one burst. The promise resolves once every piece is gone or `signal` aborts, and rejects with the error a custom shape threw. On a server it resolves at once.

- `from`: an `Element` or a `Point` the pieces burst out of; the whole page when left out. An element the page is not showing throws nothing
- `colors`: a CSS color, a [`@sdxc/color`](https://www.npmjs.com/package/@sdxc/color) `Color`, or an array of them; each piece's back is a darker shade of its front
- `shapes`: a built-in name (`"rectangle"`, `"circle"`, `"heart"`, `"star"`), a `Shape`, or an array mixing both
- `signal`: an `AbortSignal` that clears the burst at once
- `random`: a [`@sdxc/random`](https://www.npmjs.com/package/@sdxc/random) stream; a seeded one repeats the burst

These numbers shape the flight:

| Option    | Meaning                                                              | Range         | Default                                        |
| --------- | -------------------------------------------------------------------- | ------------- | ---------------------------------------------- |
| `count`   | How many pieces, a whole number                                      | 0 to 1000     | 50 from an element or point, 160 over the page |
| `spread`  | The angle pieces fan out over, in degrees                            | 0 to 360      | 110 from an element or point, 50 over the page |
| `angle`   | Degrees clockwise from straight up; over the page, both sides mirror | -360 to 360   | Up, or toward the page's middle                |
| `speed`   | How hard pieces are thrown, as a multiple                            | 0 to 10       | 1                                              |
| `gravity` | The pull down, as a multiple; negative lifts                         | -10 to 10     | 1                                              |
| `drag`    | How much the air slows pieces, as a multiple                         | 0 to 10       | 1                                              |
| `drift`   | Wind to the right, in pixels per second                              | -1000 to 1000 | 0                                              |
| `size`    | How big pieces are, as a multiple                                    | 0 to 10       | 1                                              |
| `life`    | How long pieces last, as a multiple                                  | 0 to 10       | 1                                              |

A number out of its range, an empty `colors` or `shapes`, or an unknown color throws a `RangeError`.

### `defineShape(draw: Shape): Shape`

Types a custom shape. `draw(context, size)` paints one piece around `0, 0` on a canvas already moved, turned and colored for it.

### `MAX_COUNT`

The most pieces one burst may throw, 1000. Bursts thrown close together share a limit of 1,500 pieces in flight, and the oldest leave first.

### `confetti` and `preload` from `@sdxc/confetti/worker`

`confetti(options)` takes the same options and gives the same promise. `preload()` starts the worker early, so the first burst shows without waiting for its download.

The worker is a file of its own, which Vite finds by itself, and a content security policy has to allow it with `worker-src 'self'`. Where it cannot start, and for custom shapes, the burst is drawn on the page.

### `Confetti` from `@sdxc/confetti/ui`

Throws a full-page burst once, when it mounts. It takes the numbers above, `colors`, and `shapes` by name. `worker` draws it in a worker, which suits a page that is still loading. `ConfettiMount` is the client entry it renders, for the app to register.

### Types

`ConfettiOptions`, `Flight`, `Point`, `Shape` and `ShapeName`.

## Pattern: Celebrate once the action succeeds

Call it after the request answers, so a failure stays quiet. Keep the element before the `await`, since `event.currentTarget` is gone after it.

```tsx
import { on } from "@remix-run/component";
import { confetti } from "@sdxc/confetti";

<button
	mix={on("click", async (event) => {
		let button = event.currentTarget;
		let response = await fetch("/goals/42/complete", { method: "POST" });
		if (response.ok) void confetti({ from: button });
	})}
>
	Complete goal
</button>;
```

## Pattern: Celebrate after a redirect

A form that posts and redirects leaves the page that was clicked. Flash a value in the session, and render the component on the page that follows; a refresh finds the value gone.

```tsx
import type { Handle } from "@remix-run/component";

import { Confetti } from "@sdxc/confetti/ui";

export function Welcome(handle: Handle<{ upgraded: boolean }>) {
	return () => (
		<main>
			<h1>Your team is ready</h1>
			{handle.props.upgraded && <Confetti />}
		</main>
	);
}
```

## Pattern: Register the client entry

The server names the component's module as `@sdxc/confetti/ui`, so the browser entry maps that name to an import its bundler resolves.

```typescript
import { run } from "@remix-run/component";

run({
	async loadModule(moduleUrl, exportName) {
		let module =
			moduleUrl === "@sdxc/confetti/ui"
				? await import("@sdxc/confetti/ui")
				: await import(moduleUrl);
		return Reflect.get(module, exportName);
	},
});
```

## Pattern: Draw your own piece

```typescript
import { confetti, defineShape } from "@sdxc/confetti";

let diamond = defineShape((context, size) => {
	context.beginPath();
	context.moveTo(0, -size / 2);
	context.lineTo(size / 2, 0);
	context.lineTo(0, size / 2);
	context.lineTo(-size / 2, 0);
	context.fill();
});

let party = defineShape((context, size) => {
	context.font = `${size * 2}px sans-serif`;
	context.textAlign = "center";
	context.textBaseline = "middle";
	context.fillText("🎉", 0, 0);
});

confetti({ shapes: [diamond, party, "circle"] });
```

## Pattern: Let balloons float up

Negative gravity lifts pieces, and little speed and more life turn a burst into a slow rise.

```typescript
import { confetti, defineShape } from "@sdxc/confetti";

let balloon = defineShape((context, size) => {
	context.font = `${size}px sans-serif`;
	context.textAlign = "center";
	context.textBaseline = "middle";
	context.fillText("🎈", 0, 0);
});

confetti({ shapes: balloon, count: 30, size: 2, speed: 0.4, gravity: -0.5, life: 2 });
```

## Pattern: Match the element's own color

A canvas cannot read `var()` or `light-dark()` from your stylesheet. The computed color can, so a burst follows the page's theme.

```typescript
import { confetti } from "@sdxc/confetti";

function celebrate(icon: Element) {
	return confetti({ from: icon, colors: getComputedStyle(icon).color });
}
```

## Pattern: Repeat a burst exactly

A seeded stream throws the same pieces every time, which keeps a screenshot test still.

```typescript
import { confetti } from "@sdxc/confetti";
import { createRandom } from "@sdxc/random";

confetti({ random: createRandom("launch-day") });
```

## Performance

Compared with [`canvas-confetti`](https://www.npmjs.com/package/canvas-confetti) and [`react-confetti`](https://www.npmjs.com/package/react-confetti) in Chromium with the CPU slowed 6 times, each throwing the same number of pieces with its own defaults. Times are per frame: the library's script, then the whole main thread in parentheses.

- `canvas-confetti` draws in a worker by default, which leaves the main thread free. The worker needs a content security policy that allows `blob:`; without it, nothing is drawn.
- `@sdxc/confetti/worker` counts both of its files.
- `react-confetti` is measured without React, then with it.

<!-- browser-bench:start -->

| Library                       | Minified and gzipped | 160 pieces        | 1000 pieces       |
| ----------------------------- | -------------------- | ----------------- | ----------------- |
| @sdxc/confetti                | 2.9 KB               | 0.31 ms (1.36 ms) | 1.07 ms (2.76 ms) |
| @sdxc/confetti/worker         | 5.1 KB               | 0.00 ms (0.76 ms) | 0.00 ms (0.78 ms) |
| canvas-confetti               | 4.3 KB               | 0.31 ms (1.32 ms) | 1.88 ms (3.08 ms) |
| canvas-confetti in its worker | 4.3 KB               | 0.00 ms (0.67 ms) | 0.00 ms (0.70 ms) |
| react-confetti                | 3.7 KB               | 0.34 ms (1.78 ms) | 2.10 ms (4.20 ms) |
| react-confetti with React     | 72.8 KB              |                   |                   |

<!-- browser-bench:end -->

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/confetti": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
