/**
 * Runs the federation package's follower store suite against the followers model on a
 * migrated in-memory D1, plus the cases the suite leaves to each store: an origin that only
 * shares a prefix with a follower's host, and a cursor minted by the other listing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { followerStoreConformance } from "@sdxc/activitypub/testing";
import { InvalidCursorError } from "@sdxc/pagination";
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { followerStore } from "~/app/models/followers";
import { testDatabase } from "~/app/test/database";
import { bindModels } from "~/app/test/models";

const ACTOR = "https://sergiodxa.com/activitypub/actor";

followerStoreConformance({
	name: "followerStore",
	create: async () => followerStore(bindModels(await testDatabase()).followers),
});

/** An accepted follower of `ACTOR` with the given id. */
function follower(id: string) {
	return {
		actor: ACTOR,
		id,
		inbox: `${id}/inbox`,
		sharedInbox: null,
		followId: `${id}#follow`,
		state: "accepted" as const,
	};
}

describe("listing followers", () => {
	test("keeps an origin to its own host, never a host it is a prefix of", async () => {
		let store = followerStore(bindModels(await testDatabase()).followers);
		let alice = follower("https://a.com/users/alice");

		unwrap(await store.put(alice));
		unwrap(await store.put(follower("https://a.com.evil.net/users/mallory")));
		unwrap(await store.put(follower("https://a.community/users/bob")));

		let page = unwrap(
			await store.list(ACTOR, { cursor: null, limit: 10, origin: "https://a.com" }),
		);

		expect(page.items).toStrictEqual([alice]);
	});

	test("matches nobody for an origin that does not parse", async () => {
		let store = followerStore(bindModels(await testDatabase()).followers);

		unwrap(await store.put(follower("https://a.com/users/alice")));

		expect(
			unwrap(await store.list(ACTOR, { cursor: null, limit: 10, origin: "a.com" })),
		).toStrictEqual({ items: [], next: null });
	});

	test("refuses a cursor minted by inboxes", async () => {
		let store = followerStore(bindModels(await testDatabase()).followers);

		unwrap(await store.put(follower("https://a.com/users/alice")));
		unwrap(await store.put(follower("https://b.com/users/bob")));

		let next = unwrap(await store.inboxes(ACTOR, { cursor: null, limit: 1 })).next;
		let listed = await store.list(ACTOR, { cursor: next, limit: 1 });

		expect(isFailure(listed) && listed.error).toBeInstanceOf(InvalidCursorError);
	});
});
