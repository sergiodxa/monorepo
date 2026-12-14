/**
 * A thread that dies mid-render: the render fails with code `"corrupt"` and the crash as its
 * cause, the pool replaces the thread, and the next render still runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";
import { ThreadError } from "@sdxc/threads";
import { expect, test, vi } from "vitest";

vi.doMock("./render.task.js", () => import("./crash.cases.js"));

let { Canvas } = await import("./canvas.js");

/** A small opaque canvas. */
function canvas(): InstanceType<typeof Canvas> {
	let drawn = new Canvas(64, 64);
	drawn.fillRect(0, 0, 64, 64, { r: 1, g: 0, b: 0, a: 1 });
	return drawn;
}

test("a crashed thread fails the render, and the next one still settles", async () => {
	let crashed = await canvas().render({ thread: true });
	expect(isFailure(crashed) && crashed.error.code).toBe("corrupt");
	expect(isFailure(crashed) && crashed.error.cause).toBeInstanceOf(ThreadError);
	expect(isFailure(crashed) && (crashed.error.cause as ThreadError).code).toBe("crashed");
	let again = await canvas().render({ thread: true });
	expect(isFailure(again) && again.error.code).toBe("corrupt");
	let inline = await canvas().render({ thread: false });
	expect(isFailure(inline)).toBe(false);
});
