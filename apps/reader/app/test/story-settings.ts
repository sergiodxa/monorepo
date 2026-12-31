/**
 * What the settings stories hold about one reader: their plan and where they stand against it,
 * the devices and agents they connected, and the filters they wrote.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { UserStore } from "~/app/models/user-store";

import { TIER_LIMITS } from "~/app/services/entitlement";
import { minutesAgo, STORY_NOW } from "~/app/test/story-clock";

/** One day, in the minutes {@link minutesAgo} counts. */
const DAY = 24 * 60;

/** A reader on the paid plan, with whatever `fields` change about where they stand. */
export function storyEntitlement(
	fields: Partial<UserStore.Entitlement> = {},
): UserStore.Entitlement {
	let tier = fields.tier ?? "paid";
	let isPaid = tier !== "free";
	return {
		tier,
		source: isPaid ? "billing" : "default",
		graceUntil: null,
		tierCheckedAt: STORY_NOW,
		limits: TIER_LIMITS[tier],
		can: {
			posts: { keep: true },
			folders: { organize: isPaid },
			tags: { label: isPaid },
			rules: { write: isPaid, apply: true },
			articles: { extract: isPaid },
			digests: { email: isPaid },
			agent: { connect: isPaid },
			library: {
				readPosts: true,
				changePosts: true,
				readFeeds: true,
				changeFeeds: true,
				leaveFeeds: true,
				readFilters: true,
				changeFilters: true,
			},
		},
		over: [],
		feeds: 42,
		saved: 318,
		posts: 6120,
		...fields,
	};
}

/** The browsers the reader registered for push. */
export const STORY_DEVICES: UserStore.Device[] = [
	{
		id: "device_mac",
		service: "web.push.apple.com",
		userAgent:
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Safari/605.1.15",
		lastDeliveredAt: minutesAgo(35),
		createdAt: minutesAgo(90 * DAY),
	},
	{
		id: "device_phone",
		service: "fcm.googleapis.com",
		userAgent:
			"Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/150.0.0.0 Mobile Safari/537.36",
		lastDeliveredAt: null,
		createdAt: minutesAgo(2 * DAY),
	},
	{
		id: "device_unnamed",
		service: "updates.push.services.mozilla.com",
		userAgent: null,
		lastDeliveredAt: minutesAgo(60 * DAY),
		createdAt: minutesAgo(200 * DAY),
	},
];

/** The reader's notification settings with everything on, and whatever `fields` change. */
export function storyNotifications(
	fields: Partial<UserStore.Notifications> = {},
): UserStore.Notifications {
	return {
		push: true,
		email: true,
		emailAllowed: true,
		address: "ada@reader.example.com",
		timeZone: "Europe/London",
		quietHours: true,
		quietFrom: 22,
		quietTo: 7,
		feeds: 3,
		devices: STORY_DEVICES,
		...fields,
	};
}

/** Tokens in each state one can be in: in use, never used, about to lapse, lapsed and revoked. */
export const STORY_TOKENS: UserStore.AgentToken[] = [
	{
		id: "token_laptop",
		name: "Laptop assistant",
		scope: "write",
		createdAt: minutesAgo(12 * DAY),
		lastUsedAt: minutesAgo(50),
		expiresAt: STORY_NOW + 78 * DAY * 60_000,
		revokedAt: null,
	},
	{
		id: "token_digest",
		name: "The weekly digest that reads everything saved and writes one summary of it",
		scope: "read",
		createdAt: minutesAgo(1 * DAY),
		lastUsedAt: null,
		expiresAt: STORY_NOW + 6 * DAY * 60_000,
		revokedAt: null,
	},
	{
		id: "token_lapsed",
		name: "Old desktop",
		scope: "read",
		createdAt: minutesAgo(120 * DAY),
		lastUsedAt: minutesAgo(40 * DAY),
		expiresAt: minutesAgo(30 * DAY),
		revokedAt: null,
	},
	{
		id: "token_revoked",
		name: "Shared machine",
		scope: "write",
		createdAt: minutesAgo(60 * DAY),
		lastUsedAt: minutesAgo(20 * DAY),
		expiresAt: STORY_NOW + 30 * DAY * 60_000,
		revokedAt: minutesAgo(19 * DAY),
	},
];

/** The filters the reader wrote, one of them never having matched. */
export const STORY_RULES: UserStore.Rule[] = [
	{
		id: "rule_sponsored",
		feedId: null,
		field: "title",
		value: "sponsored",
		action: "drop",
		matches: 218,
		lastMatchedAt: minutesAgo(4 * 60),
	},
	{
		id: "rule_ferry",
		feedId: "feed_harbor",
		field: "summary",
		value: "ferry",
		action: "flag",
		matches: 1,
		lastMatchedAt: minutesAgo(9 * DAY),
	},
	{
		id: "rule_path",
		feedId: "feed_atlas",
		field: "url",
		value: "https://atlas.example.com/archive/scans/1911-1938/barometer-corrections/",
		action: "mark_read",
		matches: 0,
		lastMatchedAt: null,
	},
];

/** Where an agent connects. */
export const STORY_ENDPOINT = "https://reader.example.com/mcp";
