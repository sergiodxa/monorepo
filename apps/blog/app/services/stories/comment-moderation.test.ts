/**
 * Tests the rules a new comment passes before it is stored: the decision over spam, contact
 * details, duplicates, trust and a busy site; what counts as contact details; how text is
 * normalized; and the rate limits each comment spends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { MemoryAdapter } from "@sdxc/rate-limit";
import { describe, expect, test, vi } from "vitest";

import type { ModerationInput } from "~/app/services/stories/comment-moderation";

import {
	assessComment,
	BURST_CIRCUIT,
	containsContact,
	decideComment,
	duplicateKey,
	normalizeBody,
	PENDING_CIRCUIT,
	withinCommentLimits,
} from "~/app/services/stories/comment-moderation";

/** A clean comment from a trusted reader on a quiet site; each test changes one thing. */
const CLEAN: ModerationInput = {
	author: false,
	trust: "trusted",
	verdict: "ham",
	contact: false,
	abusive: false,
	duplicate: false,
	pending: 0,
	recent: 0,
};

describe("decideComment", () => {
	test("publishes a trusted reader's clean comment", () => {
		expect(decideComment(CLEAN)).toEqual({ outcome: "publish" });
	});

	test("holds a new reader's comment until they are trusted", () => {
		expect(decideComment({ ...CLEAN, trust: "new" })).toEqual({
			outcome: "hold",
			reason: "new-commenter",
		});
	});

	test("holds contact details whoever writes them, trusted readers included", () => {
		expect(decideComment({ ...CLEAN, contact: true })).toEqual({
			outcome: "hold",
			reason: "contact",
		});
	});

	test("holds abuse whoever writes it, naming it before a link in the same comment", () => {
		expect(decideComment({ ...CLEAN, abusive: true, contact: true })).toEqual({
			outcome: "hold",
			reason: "abuse",
		});
		expect(decideComment({ ...CLEAN, author: true, abusive: true })).toEqual({
			outcome: "publish",
		});
	});

	test("refuses spam and holds an unsure score", () => {
		expect(decideComment({ ...CLEAN, verdict: "spam" })).toEqual({
			outcome: "refuse",
			reason: "spam",
		});
		expect(decideComment({ ...CLEAN, verdict: "unsure" })).toEqual({
			outcome: "hold",
			reason: "unsure",
		});
	});

	test("refuses the same text posted twice", () => {
		expect(decideComment({ ...CLEAN, duplicate: true })).toEqual({
			outcome: "refuse",
			reason: "duplicate",
		});
	});

	test("holds untrusted readers while the site is busy, and lets trusted ones through", () => {
		let busy = { ...CLEAN, trust: "new" as const, pending: PENDING_CIRCUIT + 1 };
		expect(decideComment(busy)).toEqual({ outcome: "hold", reason: "busy" });
		expect(decideComment({ ...busy, pending: 0, recent: BURST_CIRCUIT + 1 })).toEqual({
			outcome: "hold",
			reason: "busy",
		});
		expect(decideComment({ ...busy, trust: "trusted" })).toEqual({ outcome: "publish" });
	});

	test("publishes the author's own comment whatever it holds", () => {
		let input = {
			...CLEAN,
			author: true,
			trust: "new" as const,
			contact: true,
			verdict: "spam" as const,
		};
		expect(decideComment(input)).toEqual({ outcome: "publish" });
	});
});

describe("containsContact", () => {
	test.each([
		"read it at https://example.com/x",
		"go to www.example.org",
		"find me on spam-site.xyz now",
		"write me at jane@example.com",
		"call +1 (555) 010-2030",
		"my number is 5550102030",
	])("finds contact details in %j", (text) => {
		expect(containsContact(text)).toBe(true);
	});

	test.each([
		"I loved chapter 12, the ending.Then again, who knows",
		"Dracaena said: 'e.g. this' and left at 3.30",
		"She was born in 1997 and that matters",
	])("reads %j as prose", (text) => {
		expect(containsContact(text)).toBe(false);
	});
});

describe("normalizeBody and duplicateKey", () => {
	test("unifies line endings, trims, and keeps at most one blank line", () => {
		expect(normalizeBody("  first  \r\n\r\n\r\n\r\nsecond \n")).toBe("first\n\nsecond");
	});

	test("compares texts with case and spacing folded", () => {
		expect(duplicateKey("Great  chapter!\nLoved it")).toBe(duplicateKey("great chapter! loved it"));
	});
});

describe("assessComment", () => {
	test("scores an ordinary comment as ham", async () => {
		let assessment = await assessComment(
			"This chapter broke my heart, the letter at the end especially.",
			{ name: "Jane", email: "jane@example.com" },
			new Date(Date.now() - 60_000),
		);
		expect(assessment.verdict).toBe("ham");
	});
});

describe("withinCommentLimits", () => {
	/** One in-memory counter per budget, as the rate limiter bindings behave within a test. */
	function memoryCounters() {
		let adapters = new Map<string, MemoryAdapter>();
		return (limit: { name: string; limit: number }) => {
			let adapter = adapters.get(limit.name);
			if (adapter === undefined) {
				adapter = new MemoryAdapter({ limit: limit.limit, window: "1 minute" });
				adapters.set(limit.name, adapter);
			}
			return adapter;
		};
	}

	test("lets a commenter post three a minute and refuses the fourth", async () => {
		let counters = memoryCounters();
		let sender = { userId: "u1", network: "n1" };
		for (let attempt = 0; attempt < 3; attempt++) {
			expect(await withinCommentLimits(counters, sender)).toBe(true);
		}
		expect(await withinCommentLimits(counters, sender)).toBe(false);
	});

	test("counts one network across commenters, five a minute", async () => {
		let counters = memoryCounters();
		for (let user = 0; user < 5; user++) {
			let sender = { userId: `u${user}`, network: "shared" };
			expect(await withinCommentLimits(counters, sender)).toBe(true);
		}
		let sixth = { userId: "u9", network: "shared" };
		expect(await withinCommentLimits(counters, sixth)).toBe(false);
	});

	test("lets a reader leave a comment on every chapter through the day, a minute apart", async () => {
		vi.useFakeTimers();
		try {
			let counters = memoryCounters();
			let sender = { userId: "u1", network: "n1" };
			for (let chapter = 0; chapter < 100; chapter++) {
				expect(await withinCommentLimits(counters, sender)).toBe(true);
				vi.advanceTimersByTime(61_000);
			}
		} finally {
			vi.useRealTimers();
		}
	});

	test("lets every comment through where no counter is bound", async () => {
		let sender = { userId: "u1", network: "n1" };
		for (let attempt = 0; attempt < 10; attempt++) {
			expect(await withinCommentLimits(() => null, sender)).toBe(true);
		}
	});
});
