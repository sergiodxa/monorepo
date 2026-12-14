/**
 * The expectations a threaded render meets on every runtime, over the observations
 * `render.cases.ts` makes there: Node and Bun in `render.test.ts`, Chromium in
 * `render.browser.test.ts`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import type { Observations } from "./render.cases.js";

/** The expectations every runtime's observations meet. */
export function describeThreadedRender(
	name: string,
	observations: () => Promise<Observations>,
): void {
	describe(name, () => {
		let seen: Promise<Observations> | undefined;
		let observed = () => (seen ??= observations());

		test("renders every scene to the same pixels as inline, in an ordinary ArrayBuffer", async () => {
			let { scenes } = await observed();
			expect(scenes.length).toBeGreaterThan(0);
			for (let scene of scenes)
				expect(scene, scene.name).toMatchObject({ same: true, plain: true });
		});

		test("leaves the calling thread free while a thread renders", async () => {
			let { busy } = await observed();
			expect(busy.threaded).toBeLessThan(busy.inline / 2);
		});

		test("stops a render mid-way when its signal aborts, and renders the next", async () => {
			let { aborted } = await observed();
			expect(aborted.code).toBe("aborted");
			expect(aborted.ms).toBeLessThan(150);
			expect(aborted.next).toBe(true);
		});

		test("shares fonts and images across concurrent renders without touching them", async () => {
			let { shared } = await observed();
			expect(shared.same).toBe(shared.renders);
			expect(shared.intact).toBe(true);
		});
	});
}
