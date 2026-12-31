/**
 * What the support pages of the published apps are shown with: the form untouched, refused with
 * every message it can answer, and sent; and their privacy policies read from their own files.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFileSync } from "node:fs";

import type { MarkdownPage } from "~/app/services/markdown-page";
import type { SupportForm } from "~/resources/views/app-pages/support-form";

import { markdownPage, STORY_HONEYPOT } from "~/app/test/stories";

/** A request for help filled in, which every state but the first and the last keeps. */
const VALUES: SupportForm.Values = {
	name: "Ada Lovelace",
	email: "ada@example.com",
	topic: "Other",
	platform: "iPhone",
	osVersion: "27.1",
	appVersion: "1.4",
	message: "The app closes when I turn the phone sideways.\nIt happens every time.",
};

/** What a support page's model holds beside its language. */
interface SupportModel {
	state: SupportForm.State;
	values: SupportForm.Values;
	issues: Array<{ path: ReadonlyArray<string>; message: string }>;
	honeypot?: typeof STORY_HONEYPOT;
}

/** A support page with its form in `state`, holding what was typed. */
function filled(state: SupportForm.State): SupportModel {
	return { state, values: VALUES, issues: [], honeypot: STORY_HONEYPOT };
}

/** The states every support page can answer with. */
export const SUPPORT = {
	idle: { ...filled("idle"), values: {} },
	invalid: {
		...filled("invalid"),
		values: { name: "Ada Lovelace", email: "ada@" },
		issues: [
			{ path: ["email"], message: "Enter a valid email address, like name@example.com." },
			{ path: ["topic"], message: "Choose what your message is about." },
			{ path: ["platform"], message: "Choose the device you use." },
			{ path: ["message"], message: "Write a message of at least 10 characters." },
		],
	},
	rateLimited: filled("rate-limited"),
	failed: filled("failed"),
	resubmit: filled("resubmit"),
	sent: { state: "sent", values: {}, issues: [] },
} satisfies Record<string, SupportModel>;

/**
 * A privacy policy as its page renders it.
 *
 * @param file The policy's file under `resources/content`, such as `encore/privacy.md`.
 */
export function policy(file: string): Pick<MarkdownPage, "document"> & MarkdownPage["frontmatter"] {
	let source = readFileSync(new URL(`../../resources/content/${file}`, import.meta.url), "utf8");
	let { document, frontmatter } = markdownPage(source);
	return { ...frontmatter, document };
}
