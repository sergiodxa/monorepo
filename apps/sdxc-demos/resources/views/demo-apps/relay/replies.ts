/**
 * The replies one visitor sent in Relay, kept in their own cookie, so a sent reply shows under
 * the conversation's messages after the post reloads it and the next visitor still meets the
 * inbox as written.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Conversation } from "~/resources/views/demo-apps/relay/data";

import { demoAppCookiePath } from "~/resources/views/demo-apps";
import { ME, NOW } from "~/resources/views/demo-apps/relay/data";

/** The cookie holding the visitor's replies, sent under Relay's own path. */
const REPLIES_COOKIE = "relay.replies";

/** A week: long enough to come back to, short enough that the demo resets itself. */
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

/** How many replies are kept; the oldest goes first, so the cookie stays small. */
const KEPT_REPLIES = 8;

/** The longest reply a cookie keeps, in characters. */
export const REPLY_LIMIT = 1200;

/** One reply the visitor sent, as the Markdown the rich-text field posted. */
export interface SentReply {
	conversationId: string;
	body: string;
	/** When, as an ISO date. */
	at: string;
}

/** Decodes base64url without padding. */
function fromBase64Url(value: string): Uint8Array {
	let base64 = value.replaceAll("-", "+").replaceAll("_", "/");
	return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

/** Encodes bytes as base64url without padding, so the value needs no cookie quoting. */
function toBase64Url(bytes: Uint8Array): string {
	let binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
	return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/** The cookie's raw value, the first one when a name repeats (the longest path wins). */
function cookieValue(header: string | null): string | undefined {
	for (let pair of (header ?? "").split(";")) {
		let [name = "", ...value] = pair.trim().split("=");
		if (name === REPLIES_COOKIE) return value.join("=");
	}
	return undefined;
}

/** Whether a decoded entry has the shape {@link repliesCookie} writes. */
function isEntry(value: unknown): value is { c: string; b: string; a: string } {
	if (typeof value !== "object" || value === null) return false;
	let entry = value as Record<string, unknown>;
	return typeof entry.c === "string" && typeof entry.b === "string" && typeof entry.a === "string";
}

/**
 * Reads the visitor's replies, oldest first. A missing or unreadable cookie reads as none,
 * so a tampered value costs the visitor their replies and nothing else.
 *
 * @param header The request's `Cookie` header.
 */
export function readReplies(header: string | null): SentReply[] {
	let value = cookieValue(header);
	if (value === undefined || value === "") return [];
	try {
		let decoded: unknown = JSON.parse(new TextDecoder().decode(fromBase64Url(value)));
		if (!Array.isArray(decoded)) return [];
		return decoded
			.filter(isEntry)
			.map((entry) => ({ conversationId: entry.c, body: entry.b, at: entry.a }));
	} catch {
		return [];
	}
}

/**
 * Whether a request carries a reply the visitor sent, so its pages render fresh rather than
 * from a copy cached for everyone.
 *
 * @param header The request's `Cookie` header.
 */
export function isPersonal(header: string | null): boolean {
	return readReplies(header).length > 0;
}

/**
 * The `Set-Cookie` value holding `replies`, the newest {@link KEPT_REPLIES} kept, each cut to
 * {@link REPLY_LIMIT} characters.
 */
export function repliesCookie(replies: SentReply[]): string {
	let kept = replies.slice(-KEPT_REPLIES).map((reply) => ({
		c: reply.conversationId,
		b: reply.body.slice(0, REPLY_LIMIT),
		a: reply.at,
	}));
	let value = toBase64Url(new TextEncoder().encode(JSON.stringify(kept)));
	return `${REPLIES_COOKIE}=${value}; Path=${demoAppCookiePath("relay")}; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax; HttpOnly`;
}

/**
 * A reply as the visitor writes it now: from the signed-in teammate, stamped at the demo's
 * frozen moment so it reads "now" beside the fixtures, with the field's trailing newline gone.
 */
export function newReply(conversationId: string, body: string): SentReply {
	return { conversationId, body: body.trim(), at: NOW };
}

/**
 * The conversation with the visitor's replies to it after its own messages, each from the
 * signed-in teammate.
 */
export function withReplies(conversation: Conversation, replies: SentReply[]): Conversation {
	let own = replies.filter((reply) => reply.conversationId === conversation.id);
	if (own.length === 0) return conversation;
	return {
		...conversation,
		messages: [
			...conversation.messages,
			...own.map((reply) => ({ from: ME, at: reply.at, paragraphs: [reply.body] })),
		],
	};
}
