/**
 * Runs the image, format, fuzz and document suites again with every document keeping its image
 * work on the calling thread, in slices, so the behaviour those suites hold with the default
 * choice holds inline too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { vi } from "vitest";

import type * as Document from "./pdf.js";

vi.doMock("./pdf.js", async (importOriginal) => {
	let actual = await importOriginal<typeof Document>();
	/** A document whose images stay on the calling thread unless a test says otherwise. */
	class InlinePDF extends actual.PDF {
		/** @param options - The test's options, over `thread: false`. */
		constructor(options: Document.PDF.Options = {}) {
			super({ thread: false, ...options });
		}
	}
	return { PDF: InlinePDF };
});

await import("./image.test.js");
await import("./image-formats.test.js");
await import("./image-fuzz.test.js");
await import("./pdf.test.js");
