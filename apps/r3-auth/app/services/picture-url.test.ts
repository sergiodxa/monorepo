/**
 * Tests of where each kind of account's picture is said to be, for apps and for this server's
 * own pages, and of the initials and colors that stand in for a missing one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { DEFAULT_PICTURE_COLORS, drawDefaultPicture } from "~/app/services/default-picture";
import { personInitials } from "~/app/services/person-initials";
import { pictureSrc, pictureUrl } from "~/app/services/picture-url";
import { ISSUER_HOST } from "~/config/oidc";

describe("pictureUrl", () => {
	test("points at this server for a hosted picture, with the version in it", () => {
		let owner = { username: "jane", avatar: "", avatar_uploaded_at: 1234 };

		expect(pictureUrl(owner)).toBe(`${ISSUER_HOST}/user/jane/avatar?v=1234`);
		expect(pictureSrc(owner)).toBe("/user/jane/avatar?v=1234");
	});

	test("keeps the address of a picture hosted elsewhere", () => {
		let owner = {
			username: "jane",
			avatar: "https://example.com/j.png",
			avatar_uploaded_at: null,
		};

		expect(pictureUrl(owner)).toBe("https://example.com/j.png");
		expect(pictureSrc(owner)).toBe("https://example.com/j.png");
	});

	test("points at this server for a person without a picture", () => {
		let owner = { username: "jane", avatar: "", avatar_uploaded_at: null };

		expect(pictureUrl(owner)).toBe(`${ISSUER_HOST}/user/jane/avatar`);
	});

	test("escapes a username, and survives one no path can carry", () => {
		let owner = { avatar: "", avatar_uploaded_at: null };

		expect(pictureUrl({ ...owner, username: "a/b?c" })).toBe(
			`${ISSUER_HOST}/user/a%2Fb%3Fc/avatar`,
		);
		expect(pictureUrl({ ...owner, username: ".." })).toBe("");
	});
});

describe("personInitials", () => {
	test.each([
		["Ada Lovelace", "ada", "AL"],
		["", "grace", "G"],
		["👩‍👩‍👧 ", "family", "👩‍👩‍👧"],
		["Émile Zola", "emile", "ÉZ"],
	])("gives %j (@%s) the initials %s", (display_name, username, expected) => {
		expect(personInitials({ display_name, username })).toBe(expected);
	});
});

/** A color's relative luminance, as WCAG defines it. */
function luminance(hex: string): number {
	let channels = [1, 3, 5].map((start) => {
		let value = parseInt(hex.slice(start, start + 2), 16) / 255;
		return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

describe("drawDefaultPicture", () => {
	test.each(DEFAULT_PICTURE_COLORS)("white can be read on %s", (color) => {
		expect(1.05 / (luminance(color) + 0.05)).toBeGreaterThanOrEqual(4.5);
	});

	test("gives a person the same color after a change of name", async () => {
		let before = await drawDefaultPicture({ id: "id-1", display_name: "Ada", username: "ada" });
		let after = await drawDefaultPicture({ id: "id-1", display_name: "Zoe", username: "zoe" });
		let fill = /<rect[^>]*fill="([^"]+)"/;

		expect(after.match(fill)?.[1]).toBe(before.match(fill)?.[1]);
		expect(after).not.toBe(before);
	});

	test("escapes a name that is markup", async () => {
		let drawing = await drawDefaultPicture({ id: "id-1", display_name: "<", username: "&" });

		expect(drawing).toContain("&lt;");
		expect(drawing).not.toContain("<<");
	});
});
