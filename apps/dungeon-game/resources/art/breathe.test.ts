/**
 * Checks that a long painting leaves room for whatever else waits, and that a short one goes on at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { breathe } from "./breathe";

/** Works without a pause for some milliseconds. */
function work(milliseconds: number): void {
	let until = performance.now() + milliseconds;
	while (performance.now() < until);
}

test("many paintings at once leave the page its turn between them", async () => {
	let turns = 0;
	let isDone = false;
	let watch = () => {
		turns++;
		if (!isDone) setImmediate(watch);
	};
	setImmediate(watch);
	let paint = async () => {
		await breathe();
		work(3);
	};
	await Promise.all(Array.from({ length: 40 }, paint));
	isDone = true;
	expect(turns).toBeGreaterThan(10);
});

test("goes on in the same turn while there is time left", async () => {
	await breathe();
	let isLater = false;
	setImmediate(() => (isLater = true));
	await breathe();
	expect(isLater).toBe(false);
});
