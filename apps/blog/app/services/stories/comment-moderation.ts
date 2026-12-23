/**
 * The rules a new comment passes through before it is stored, cheapest first: the burst limits,
 * then one decision from what is known about the text and its author. Every rule here is pure or
 * takes its counters as an argument, so each holds in a unit test.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Adapter } from "@sdxc/rate-limit";
import type { SpamFilter } from "@sdxc/spam";

import { isFailure } from "@sdxc/result";
import { createSpamFilter, DEFAULT_RULES } from "@sdxc/spam";

import type { CommenterTrust } from "~/app/models/story-commenters";

/** The longest comment, in characters. */
export const COMMENT_MAX_LENGTH = 1000;

/** How long after posting a commenter can still edit, in milliseconds. */
export const EDIT_WINDOW_MS = 15 * 60 * 1000;

/** How long the same text cannot be posted again anywhere on the site, in milliseconds. */
export const DUPLICATE_WINDOW_MS = 24 * 60 * 60 * 1000;

/** Comments waiting for review past which every comment from someone not trusted is held. */
export const PENDING_CIRCUIT = 20;

/** Comments the site may receive in {@link BURST_WINDOW_MS} before untrusted ones are held. */
export const BURST_CIRCUIT = 60;

/** The window {@link BURST_CIRCUIT} counts over, in milliseconds. */
export const BURST_WINDOW_MS = 10 * 60 * 1000;

/** Why a comment waits for the author's review. */
export type HoldReason = "abuse" | "contact" | "unsure" | "busy" | "new-commenter";

/** Why a comment is turned away without being stored. */
export type RefuseReason = "duplicate" | "spam";

/** What happens to a new comment. */
export type ModerationDecision =
	| { outcome: "publish" }
	| { outcome: "hold"; reason: HoldReason }
	| { outcome: "refuse"; reason: RefuseReason };

/** Everything the decision reads about a comment and the site at the moment it arrives. */
export interface ModerationInput {
	/** Whether an admin wrote it; the author's own comments always publish. */
	author: boolean;
	trust: CommenterTrust;
	verdict: SpamFilter.Verdict;
	/** Whether the text holds a link, an email address or a phone number. */
	contact: boolean;
	/** Whether the same text was posted within {@link DUPLICATE_WINDOW_MS}. */
	duplicate: boolean;
	/** Whether the text holds a slur or tells someone to hurt themselves. */
	abusive: boolean;
	/** Comments waiting for review across the site. */
	pending: number;
	/** Comments received across the site within {@link BURST_WINDOW_MS}. */
	recent: number;
}

/**
 * Decides a new comment's fate: a duplicate or spam is refused; abuse, contact details, an
 * unsure score, a busy site or a new commenter hold it; anything else publishes. Abuse and
 * contact details hold even a trusted commenter's comment, so neither reaches readers unseen.
 *
 * @param input What is known about the comment.
 */
export function decideComment(input: ModerationInput): ModerationDecision {
	if (input.author) return { outcome: "publish" };
	if (input.duplicate) return { outcome: "refuse", reason: "duplicate" };
	if (input.verdict === "spam") return { outcome: "refuse", reason: "spam" };
	if (input.abusive) return { outcome: "hold", reason: "abuse" };
	if (input.contact) return { outcome: "hold", reason: "contact" };
	if (input.verdict === "unsure") return { outcome: "hold", reason: "unsure" };
	if (input.trust === "trusted") return { outcome: "publish" };
	if (input.pending > PENDING_CIRCUIT || input.recent > BURST_CIRCUIT) {
		return { outcome: "hold", reason: "busy" };
	}
	return { outcome: "hold", reason: "new-commenter" };
}

/** Top-level domains a bare `name.tld` is read as a link under; others read as prose. */
const LINK_TLDS =
	"com|net|org|io|co|me|info|biz|xyz|ru|cn|uk|de|fr|es|ar|br|app|dev|ly|gg|tv|link|site|online|shop|top|club|live|store";

/** A URL with a scheme or `www.`, or a bare domain under one of {@link LINK_TLDS}. */
const LINK = new RegExp(
	`(?:[a-z][a-z0-9+.-]*:\\/\\/\\S|\\bwww\\.\\S|\\b[a-z0-9-]+(?:\\.[a-z0-9-]+)*\\.(?:${LINK_TLDS})\\b)`,
	"i",
);

/** An email address. */
const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;

/** A run that may be a phone number: digits with the separators people type between them. */
const PHONE_RUN = /\+?\d[\d\s().-]{5,}\d/g;

/**
 * Whether a comment holds a link, an email address or a phone number, the details a spammer
 * needs a reader to see. A phone number is a run of 7 to 15 digits.
 *
 * @param text The comment's body.
 */
export function containsContact(text: string): boolean {
	if (LINK.test(text) || EMAIL.test(text)) return true;
	for (let run of text.match(PHONE_RUN) ?? []) {
		let digits = run.replace(/\D/g, "").length;
		if (digits >= 7 && digits <= 15) return true;
	}
	return false;
}

/**
 * A comment as stored: line endings unified, trailing spaces dropped, at most one blank line
 * between paragraphs, and no space around the whole.
 *
 * @param text The comment as typed.
 */
export function normalizeBody(text: string): string {
	return text
		.replace(/\r\n?/g, "\n")
		.replace(/[ \t]+\n/g, "\n")
		.replace(/\n{3,}/g, "\n\n")
		.trim();
}

/**
 * The text two comments are compared by to find a duplicate: case and spacing folded, so the
 * same message pasted with other line breaks is still the same.
 *
 * @param body A normalized comment.
 */
export function duplicateKey(body: string): string {
	return body.toLowerCase().replace(/\s+/g, " ").trim();
}

/** The author details the spam filter reads beside the text. */
export interface CommentAuthor {
	name: string;
	email: string;
	ip?: string;
	userAgent?: string;
}

/**
 * Scores a comment with the free local rules, which send nothing anywhere. The signed render
 * time lets the timing rule spot a form filled faster than a person types.
 *
 * @param body The comment's normalized text.
 * @param author Who wrote it, from their account and the request.
 * @param renderedAt When the form was rendered, as its honeypot token signed it.
 */
export function assessComment(
	body: string,
	author: CommentAuthor,
	renderedAt: Date | undefined,
): Promise<SpamFilter.Assessment> {
	return createSpamFilter({ checks: DEFAULT_RULES }).check({
		content: body,
		format: "text",
		author,
		renderedAt,
	});
}

/** One budget a commenter spends with every comment, counted over a minute. */
export interface CommentLimit {
	/** Names the budget in the counter's key, so budgets never share counts. */
	name: string;
	/** Comments allowed a minute, equal to its binding's `simple.limit` in `wrangler.jsonc`. */
	limit: number;
	/** What one budget belongs to. */
	scope: "commenter" | "network";
}

/**
 * The budgets every comment spends: per commenter, and per client network (an IPv4 address or
 * IPv6 `/64`, hashed) shared by everyone on it. They stop comments sent in a row; a reader may
 * leave as many in a day as they like, one or two on each chapter they read.
 */
export const COMMENT_LIMITS: ReadonlyArray<CommentLimit> = [
	{ name: "commenter", limit: 3, scope: "commenter" },
	{ name: "network", limit: 5, scope: "network" },
];

/** Who a comment's budgets belong to. */
export interface CommentSender {
	userId: string;
	/** The hashed client network, never the address itself. */
	network: string;
}

/**
 * Spends one unit of every budget and answers whether the comment may go on. A budget with no
 * counter, or whose counter cannot answer, lets the comment through, since moderation still
 * reviews it.
 *
 * @param adapterFor The counter each budget spends against, or `null` for none.
 * @param sender Whose budgets they are.
 */
export async function withinCommentLimits(
	adapterFor: (limit: CommentLimit) => Adapter | null,
	sender: CommentSender,
): Promise<boolean> {
	for (let limit of COMMENT_LIMITS) {
		let adapter = adapterFor(limit);
		if (adapter === null) continue;
		let key = limit.scope === "commenter" ? sender.userId : sender.network;
		let decision = await adapter.consume(`comments:${limit.name}:${key}`);
		if (isFailure(decision)) continue;
		if (!decision.data.allowed) return false;
	}
	return true;
}
