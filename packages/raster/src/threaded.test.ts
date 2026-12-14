/**
 * Runs every pixel suite again with each render forced onto a thread, so what those suites hold
 * inline holds on a thread too, byte for byte.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { vi } from "vitest";

import type * as CanvasModule from "./canvas.js";

vi.doMock("./canvas.js", async (importOriginal) => {
	let actual = await importOriginal<typeof CanvasModule>();
	/** A canvas whose renders run on the shared pool unless told otherwise. */
	class ThreadedCanvas extends actual.Canvas {
		override render(options: Parameters<CanvasModule.Canvas["render"]>[0] = {}) {
			return super.render({ thread: true, ...options });
		}
	}
	return { Canvas: ThreadedCanvas };
});

await import("./canvas.test.js");
await import("./fast-paths.test.js");
await import("./path-svg.test.js");
await import("./pattern.test.js");
await import("./text.test.js");
