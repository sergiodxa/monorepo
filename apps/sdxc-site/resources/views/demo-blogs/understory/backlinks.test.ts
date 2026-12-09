/**
 * Tests for Understory's link graph, read over the blog's own posts so a change to how posts
 * carry their links shows up as a missing backlink.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { listPosts } from "~/app/services/demo-blogs";
import UNDERSTORY from "~/resources/views/demo-blogs/understory";
import { backlinksTo, termsUsedBy } from "~/resources/views/demo-blogs/understory/backlinks";

describe("Understory's link graph", () => {
	test("lists the posts that link to a glossary term", async () => {
		let posts = await listPosts(UNDERSTORY);
		let crdt = posts.find((post) => post.path === "glossary/crdt")!;
		let linking = backlinksTo(posts, crdt).map((post) => post.slug);
		expect(linking).toEqual(
			expect.arrayContaining([
				"conflicts-are-a-product-decision",
				"sync-from-scratch-merging",
				"the-server-is-a-peer",
			]),
		);
	});

	test("lists the terms a post uses", async () => {
		let posts = await listPosts(UNDERSTORY);
		let merging = posts.find((post) => post.slug === "sync-from-scratch-merging")!;
		expect(termsUsedBy(posts, merging).map((post) => post.path)).toContain("glossary/crdt");
	});
});
