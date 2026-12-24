/**
 * What links and search read of a page. A source knows nothing of the tags an app registers, so tag
 * markup is taken out before the Markdown is parsed: text inside any tag counts, and spoilers never do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { toPlainText } from "@sdxc/markdown/plain";
import { crossReferences, referenceMatcher, wiki } from "@sdxc/markdown/plugin/cross-references";
import { isFailure } from "@sdxc/result";

import type { Page } from "../types.js";

/** What {@link readPageText} finds. */
export interface PageText {
	/** The targets of the page's links as written, those of cards, maps, spoilers and the infobox included. */
	links: string[];
	/** The body as one line of plain text with spoilers left out; empty for a page that is a spoiler. */
	text: string;
}

const LINKS = [wiki()] as const;

const findLinks = referenceMatcher(LINKS);

/**
 * The parts of Markdown that matter for finding tags, in the order they win: an escaped character,
 * code whose tags are only shown, comments, and tags with `>` allowed inside quoted attributes.
 */
const TOKEN = new RegExp(
	[
		String.raw`\\[\s\S]`,
		String.raw`(?<code>^[^\S\n]*(?<fence>${"`"}{3,}|~{3,})[^\n]*(?:\n[\s\S]*?(?:^[^\S\n]*\k<fence>[${"`"}~]*[^\S\n]*$|$(?![\s\S]))|$(?![\s\S]))|(?<!${"`"})(?<ticks>${"`"}+)(?!${"`"})(?:(?!\n[^\S\n]*\n)[\s\S])*?(?<!${"`"})\k<ticks>(?!${"`"}))`,
		String.raw`(?<comment>\{/\*[\s\S]*?\*/\}|<!--[\s\S]*?-->)`,
		String.raw`<(?<close>/?)(?<name>[a-z][\w-]*)(?<attributes>(?:[\s/](?:"[^"]*"|'[^']*'|[^"'>])*)?)>`,
	].join("|"),
	"gimu",
);

/**
 * @param page - The page to read; its Markdown is parsed on every call, so callers keep the answer
 * @returns Its links and its searchable text
 */
export function readPageText(page: Page): PageText {
	let body = withoutTags(page.body);
	let whole = parse(body.whole);
	let visible = body.whole === body.visible ? whole : parse(body.visible);

	let links = [...inlineLinks(page.see), ...body.links, ...whole.links];
	for (let group of page.infobox?.groups ?? []) {
		for (let row of group.rows) {
			if (typeof row.value === "string") links.push(...inlineLinks(row.value));
		}
	}

	return { links, text: page.spoiler ? "" : visible.text };
}

/** The links of a line of Markdown outside the body. */
function inlineLinks(value: string | undefined): string[] {
	if (value === undefined) return [];
	let { whole, links } = withoutTags(value);
	return [...links, ...parse(whole).links];
}

/** Markdown with its tags taken out. */
interface Untagged {
	/** Everything the tags wrapped. */
	whole: string;
	/** The same, without what spoilers hide. */
	visible: string;
	/** Links written in the tags' attributes. */
	links: string[];
}

/**
 * Takes tags out and keeps what they wrap. A spoiler nobody closed hides the rest of the page, since
 * showing it could give the secret away. An `item` reads as the link it draws.
 */
function withoutTags(markdown: string): Untagged {
	let whole = "";
	let visible = "";
	let links: string[] = [];
	let depth = 0;
	let index = 0;

	function keep(text: string): void {
		whole += text;
		if (depth === 0) visible += text;
	}

	for (let match of markdown.matchAll(TOKEN)) {
		keep(markdown.slice(index, match.index));
		index = match.index + match[0].length;

		let { comment, name, close, attributes = "" } = match.groups ?? {};
		if (comment !== undefined) continue;
		if (name === undefined) {
			keep(match[0]);
			continue;
		}

		links.push(...findLinks(attributes).map((link) => link.target));
		let tag = name.toLowerCase();
		if (tag === "item") keep(itemLink(attributes));
		if (tag === "cards" || tag === "map") links.push(...pagesNamed(tag, attributes));
		if (tag === "spoiler" && !attributes.endsWith("/")) {
			keep(" ");
			depth = close ? Math.max(0, depth - 1) : depth + 1;
		}
	}
	keep(markdown.slice(index));

	return { whole, visible, links };
}

/** The wiki link an `item` tag stands for; empty when it names no page. */
function itemLink(attributes: string): string {
	let match = /\spage=(?:"(?<double>[^"]*)"|'(?<single>[^']*)')/u.exec(attributes);
	let target = match?.groups?.double ?? match?.groups?.single;
	return target ? `[[${target}]]` : "";
}

/** The list of pages of each tag that links to several. */
const PAGE_LISTS = {
	/** `pages={["Skeleton", "Hydra"]}` */
	cards: /\spages=\{\s*\[([^\]]*)\]\s*\}/u,
	/** `markers={[{ page: "Caves", x: 1, y: 2 }]}` */
	map: /\smarkers=\{\s*\[([^\]]*)\]\s*\}/u,
} as const;

/** The pages a tag names without a link in brackets, which it draws as links all the same. */
function pagesNamed(tag: keyof typeof PAGE_LISTS, attributes: string): string[] {
	let list = PAGE_LISTS[tag].exec(attributes)?.[1] ?? "";
	let name = tag === "cards" ? /("[^"]*"|'[^']*')/gu : /["']?page["']?\s*:\s*("[^"]*"|'[^']*')/gu;
	return Array.from(list.matchAll(name), (match) => match[1]!.slice(1, -1)).filter(Boolean);
}

/**
 * Reads Markdown whose tags are gone. Text the parser refuses reads as empty, so one broken page leaves
 * search and links working for the others; opening that page reports what is wrong with it.
 */
function parse(markdown: string): PageText {
	let parsed = Markdown.parse(markdown, { crossReferences: LINKS });
	if (isFailure(parsed)) return { links: [], text: "" };

	let labeled = Markdown.walk(parsed.data.document, crossReferences(LINKS, { href: () => "#" }));
	let document = isFailure(labeled) ? parsed.data.document : labeled.data;
	return {
		links: parsed.data.crossReferences.map((link) => link.target),
		text: toPlainText(document).replace(/\s+/gu, " ").trim(),
	};
}
