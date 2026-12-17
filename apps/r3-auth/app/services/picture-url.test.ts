/**
 * Tests of where each kind of account's picture is said to be, for apps and for this server's
 * own pages, and of the letter and the gradient that stand in for a missing one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Color } from "@sdxc/color";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { drawDefaultPicture } from "~/app/services/default-picture";
import { personLetter } from "~/app/services/person-letter";
import { pictureSrc, pictureUrl } from "~/app/services/picture-url";
import { ISSUER_HOST } from "~/config/oidc";

describe("pictureUrl", () => {
	test("points at this server for a hosted picture, with the version in it", () => {
		let owner = { username: "jane", updated_at: 99, avatar: "", avatar_uploaded_at: 1234 };

		expect(pictureUrl(owner)).toBe(`${ISSUER_HOST}/user/jane/avatar?v=1234`);
		expect(pictureSrc(owner)).toBe("/user/jane/avatar?v=1234");
	});

	test("keeps the address of a picture hosted elsewhere", () => {
		let owner = {
			username: "jane",
			updated_at: 99,
			avatar: "https://example.com/j.png",
			avatar_uploaded_at: null,
		};

		expect(pictureUrl(owner)).toBe("https://example.com/j.png");
		expect(pictureSrc(owner)).toBe("https://example.com/j.png");
	});

	test("points at this server for a person without a picture", () => {
		let owner = { username: "jane", updated_at: 99, avatar: "", avatar_uploaded_at: null };

		expect(pictureUrl(owner)).toBe(`${ISSUER_HOST}/user/jane/avatar?v=99`);
	});

	test("escapes a username, and survives one no path can carry", () => {
		let owner = { updated_at: 99, avatar: "", avatar_uploaded_at: null };

		expect(pictureUrl({ ...owner, username: "a/b?c" })).toBe(
			`${ISSUER_HOST}/user/a%2Fb%3Fc/avatar?v=99`,
		);
		expect(pictureUrl({ ...owner, username: ".." })).toBe("");
	});
});

describe("personLetter", () => {
	test.each([
		["Ada Lovelace", "ada", "A"],
		["Sergio Daniel Xalambrí Caeiro", "dxa", "S"],
		["", "grace", "g"],
		["👩‍👩‍👧 ", "family", "👩‍👩‍👧"],
		["émile zola", "ez", "é"],
		["山田 太郎", "taro", "山"],
		["か\u3099く", "gaku", "か\u3099"],
		["김민준", "minjun", "김"],
		["क्षितिज", "kshitij", "क्षि"],
		["محمد", "mohamed", "م"],
		["გიორგი", "giorgi", "გ"],
	])("gives %j (@%s) the letter %s", (display_name, username, expected) => {
		expect(personLetter({ display_name, username })).toBe(expected);
	});
});

describe("drawDefaultPicture", () => {
	/** A person who never gave a name, so their username stands in for it. */
	let unnamed = (id: string) => ({ id, display_name: "ada", username: "ada" });

	test("gives each person a gradient of their own, the same every time", async () => {
		let ids = Array.from({ length: 200 }, (_, index) => `id-${index}`);
		let drawings = await Promise.all(ids.map((id) => drawDefaultPicture(unnamed(id))));

		expect(new Set(drawings).size).toBe(ids.length);
		expect(await drawDefaultPicture(unnamed("id-0"))).toBe(drawings[0]);
	});

	test("adds the letter once a person gives a name, over the same colors", async () => {
		let before = await drawDefaultPicture(unnamed("id-1"));
		let after = await drawDefaultPicture({ ...unnamed("id-1"), display_name: "Ada Lovelace" });

		expect(before).not.toContain("<text");
		expect(after).toContain(">A</text>");
		expect(after.replace(/<text.*<\/text>/s, "")).toBe(before);
	});

	test("keeps the letter readable on every color, for anyone", async () => {
		for (let index = 0; index < 200; index++) {
			let drawing = await drawDefaultPicture({ ...unnamed(`id-${index}`), display_name: "Ada" });
			let colors = drawing.match(/#[0-9a-f]{6}/g)!.map((hex) => unwrap(Color.parse(hex)));
			let ink = colors.pop()!;

			expect(colors).toHaveLength(7);
			for (let color of colors) expect(ink.contrast(color).ratio).toBeGreaterThanOrEqual(4.5);
		}
	});

	test("escapes a name that is markup", async () => {
		let drawing = await drawDefaultPicture({ ...unnamed("id-1"), display_name: "<" });

		expect(drawing).toContain(">&lt;</text>");
	});
});
