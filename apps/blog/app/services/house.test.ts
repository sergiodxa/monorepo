/**
 * Tests how the house places posts and collections in rooms: a kind's default room, a room the
 * post names, a reference's provider, the rooms of the collections a post is filed in, the
 * Attic for archived projects, and a room that stays closed while it has nothing real.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import { serializeTopicIds } from "~/app/models/placement";
import { collectionValues } from "~/app/models/topics";
import {
	collectionRoomOf,
	isRoomOpen,
	postsIn,
	primaryRoomOf,
	readHouse,
} from "~/app/services/house";
import { testDatabase } from "~/app/test/database";
import { seedAuthor } from "~/app/test/fixtures";
import { bindModels } from "~/app/test/models";

/** A publish date safely in the past. */
const PAST = "2026-01-15T10:00:00.000Z";

let db: Database;
let author: string;

beforeEach(async () => {
	db = await testDatabase();
	author = await seedAuthor(db);
});

describe("primaryRoomOf", () => {
	test("puts each kind in its room when the post names none", () => {
		expect(primaryRoomOf("article", undefined)).toBe("study");
		expect(primaryRoomOf("release", undefined)).toBe("workshop");
		expect(primaryRoomOf("til", undefined)).toBe("schoolroom");
		expect(primaryRoomOf("chapter", undefined)).toBe("library");
		expect(primaryRoomOf("note", undefined)).toBe("living-room");
	});

	test("lets a reference's provider and then a named room override the kind", () => {
		expect(primaryRoomOf("note", undefined, "anilist")).toBe("screening-room");
		expect(primaryRoomOf("note", undefined, "apple-music")).toBe("music-room");
		expect(primaryRoomOf("article", "game-room", "anilist")).toBe("game-room");
	});

	test("files an archived project in the Attic", () => {
		expect(collectionRoomOf({ type: "project", archived: false })).toBe("workshop");
		expect(collectionRoomOf({ type: "project", archived: true })).toBe("attic");
		expect(collectionRoomOf({ type: "notebook", archived: false })).toBe("schoolroom");
	});
});

describe("readHouse", () => {
	test("shows a post in its own room and in every collection's room it is filed in", async () => {
		let models = bindModels(db);
		let project = unwrap(
			await models.projects.create(collectionValues("project", { slug: "kit", title: "Kit" })),
		);
		unwrap(
			await models.articles.create({
				author_id: author,
				published_at: PAST,
				meta: {
					slug: "about-the-kit",
					title: "About the kit",
					content: "Words.",
					topics: serializeTopicIds([project.id]),
				},
			}),
		);

		let house = await readHouse(models);
		expect(postsIn(house, "study").map((post) => post.title)).toEqual(["About the kit"]);
		expect(postsIn(house, "workshop").map((post) => post.title)).toEqual(["About the kit"]);
		expect(house.collections.map((entry) => [entry.topic.title, entry.count])).toEqual([
			["Kit", 1],
		]);
	});

	test("keeps a room closed until something real is in it", async () => {
		let models = bindModels(db);
		expect(isRoomOpen(await readHouse(models), "game-room")).toBe(false);
		expect(isRoomOpen(await readHouse(models), "game-room", true)).toBe(true);

		unwrap(
			await models.notes.create({
				author_id: author,
				published_at: PAST,
				meta: { slug: "a1", content: "A board game night.", room: "game-room" },
			}),
		);
		expect(isRoomOpen(await readHouse(models), "game-room")).toBe(true);
	});

	test("leaves previews out of every room", async () => {
		let models = bindModels(db);
		unwrap(
			await models.notes.create({
				author_id: author,
				published_at: "2099-01-01T00:00:00.000Z",
				meta: { slug: "later", content: "Not yet." },
			}),
		);
		expect(postsIn(await readHouse(models), "living-room")).toEqual([]);
	});
});
