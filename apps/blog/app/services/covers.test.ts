/**
 * Cover keys: only AniList cover images map to a house path and back, so the cover route can
 * never fetch another host or path.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { coverHref, coverKey, originOf } from "~/app/services/covers";

const COVER =
	"https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx212888-NhyvqPt5aIuJ.jpg";

describe("covers", () => {
	test("maps an AniList cover to the house path and back", () => {
		let key = coverKey(COVER);
		expect(key).toBe("anilist/media/anime/cover/large/bx212888-NhyvqPt5aIuJ.jpg");
		expect(originOf(key ?? "")).toBe(COVER);
		expect(coverHref(COVER)).toBe(
			"/covers/anilist/media/anime/cover/large/bx212888-NhyvqPt5aIuJ.jpg",
		);
	});

	test("leaves any other image URL as given", () => {
		let other = "https://is1-ssl.mzstatic.com/image/thumb/a.jpg";
		expect(coverKey(other)).toBeNull();
		expect(coverHref(other)).toBe(other);
	});

	test("refuses keys outside AniList's cover folders", () => {
		expect(originOf("anilist/media/anime/cover/large/../../x.jpg")).toBeNull();
		expect(originOf("anilist/user/avatar/large/a.png")).toBeNull();
		expect(originOf("other/media/anime/cover/large/a.jpg")).toBeNull();
	});
});
