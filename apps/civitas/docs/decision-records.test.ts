/**
 * Every civitas decision record keeps a number of its own, so a link to `ADR-0NN` always names
 * one record. Sessions write records in parallel and take a number at landing; this catches a
 * landing that reused a number already on `main`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readdirSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "vitest";

/** The civitas decision records, from the repository root. */
const RECORDS = join(import.meta.dirname, "../../../docs/adr/civitas");

test("no two civitas decision records share a number", () => {
	let files = readdirSync(RECORDS).filter((file) => /^ADR-\d+-/.test(file));
	let byNumber = new Map<string, string[]>();
	for (let file of files) {
		let number = file.split("-")[1] ?? "";
		byNumber.set(number, [...(byNumber.get(number) ?? []), file]);
	}
	let shared = [...byNumber.values()].filter((group) => group.length > 1);
	expect(files.length).toBeGreaterThan(0);
	expect(shared).toEqual([]);
});
