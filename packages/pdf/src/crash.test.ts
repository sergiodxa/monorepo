/**
 * Tests for a thread that dies under an image, and one that cannot load the image task: a crash
 * is an `invalid-image` failure carrying the `ThreadError`, and the pool replaces the thread;
 * a handler that does not load sends this and every later image inline, with the same bytes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Lazy, TaskDeclaration, TaskHandler } from "@sdxc/threads";

import { encode } from "@sdxc/png/encode";
import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { ThreadError, Threads, lazy } from "@sdxc/threads";
import { describe, expect, test, vi } from "vitest";

import { PDF } from "./pdf.js";
import { picture } from "./threaded.cases.js";

/** Which handler replaces the image task: the crashing one, the missing one, or none. */
let replacement: "crash" | "missing" | null = null;

/** The runner's own `map`, which every replacement ends in. */
const ORIGINAL_MAP = Reflect.get(Threads.prototype, "map") as Threads["map"];

vi.spyOn(Threads.prototype, "map").mockImplementation(function mapReplacing(
	this: Threads,
	declaration: TaskDeclaration,
	handler: TaskHandler<TaskDeclaration> | Lazy<TaskHandler<TaskDeclaration>>,
) {
	if (declaration.name !== "pdf.image" || replacement === null) {
		return ORIGINAL_MAP.call(this, declaration, handler);
	}
	let chosen = replacement;
	return ORIGINAL_MAP.call(
		this,
		declaration,
		lazy(async () => {
			let module = await import("./crash.cases.js");
			return { default: chosen === "crash" ? module.default : module.missing };
		}),
	);
});

/** A PNG large enough to take a moment, with an alpha corner. */
const FILE = unwrap(await encode(picture(800, 600, true), { thread: false }).bytes());

/** The file a one-image document writes. */
async function written(thread: boolean): Promise<Uint8Array> {
	let pdf = new PDF({ thread });
	let image = unwrap(await pdf.image(FILE));
	pdf.page().image(image, { x: 0, y: 0, width: 300 });
	return await pdf.bytes();
}

describe("a thread that crashes under an image", () => {
	test("fails the image as invalid-image with the ThreadError, and the next one reads", async () => {
		replacement = "crash";
		let result = await new PDF({ thread: true }).image(FILE);
		expect(isFailure(result) && result.error.code).toBe("invalid-image");
		expect(isFailure(result) && result.error.cause).toBeInstanceOf(ThreadError);
		expect(isFailure(result) && (result.error.cause as ThreadError).code).toBe("crashed");
		replacement = null;
		expect(isSuccess(await new PDF({ thread: true }).image(FILE))).toBe(true);
	});
});

describe("a thread that cannot load the image task", () => {
	test("runs the image inline with the same bytes, and later images too", async () => {
		let inline = await written(false);
		replacement = "missing";
		expect(await written(true)).toEqual(inline);
		replacement = null;
		expect(await written(true)).toEqual(inline);
	});
});
