/**
 * Embeds: the tags `@sdxc/markdown/plugin/embeds` makes of a pasted link, such as
 * `<youtube id="…" url="…" />`, drawn as a sandboxed player while editing. Every embed keeps
 * its `url`, so a renderer without a player for it still shows a link.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";
import type { EmbedProvider } from "@sdxc/markdown/plugin/embeds";

import { embeds as embedVisitor, vimeo, youtube } from "@sdxc/markdown/plugin/embeds";

import type { NodeView, NodeViewContext, NodeViewFactory } from "../lib/dom.js";
import type { Extension, PasteContext } from "../lib/extension.js";
import type { SlashCommand } from "../lib/suggest.js";

import { insertBlock } from "../lib/rules.js";
import { runsAt } from "../lib/state.js";
import { NO_POSITION } from "../lib/tree.js";

/** How embeds recognize links and play them. */
export interface EmbedsOptions {
	/**
	 * The providers a link is matched against, in order; each one's tag is an embed.
	 * @default [youtube(), vimeo()]
	 */
	providers?: EmbedProvider[];
	/**
	 * @returns The address of the frame that plays an embed tag, or `undefined` for a link card
	 * @default embedFrame
	 */
	frame?: (tag: Markdown.Tag) => string | undefined;
}

/**
 * Registers a tag per provider plus `embed`, for a link no provider claims, and draws each as
 * a sandboxed player or a link card. A URL pasted on an empty line becomes the matching
 * provider's tag, the same one `@sdxc/markdown/plugin/embeds` writes, so renderers share it.
 */
export function embeds(options: EmbedsOptions = {}): Extension {
	let providers = options.providers ?? [youtube(), vimeo()];
	let frame = options.frame ?? embedFrame;
	let visitor = embedVisitor(providers);
	let names = [...new Set([...providers.map((provider) => provider.name), "embed"])];
	let view: NodeViewFactory = (node, context) => embedView(node, context, frame, providers);
	return {
		markdown: { tags: Object.fromEntries(names.map((name) => [name, { content: "none" }])) },
		views: Object.fromEntries(names.map((name) => [name, view])),
		pasted: (blocks, context) => {
			let [block] = blocks;
			if (blocks.length !== 1 || block?.type !== "paragraph" || !onEmptyLine(context))
				return blocks;
			let tag = visitor.paragraph(block);
			return tag ? [tag] : blocks;
		},
	};
}

/** @returns The slash command that inserts an empty embed, which asks for its link */
export function embedCommands(): SlashCommand[] {
	return [
		{
			label: "Embed",
			keywords: ["video", "youtube", "vimeo", "iframe", "link"],
			run: (state) => insertBlock(state, embedTag("embed", { url: "" })),
		},
	];
}

/**
 * @returns The player for a `youtube` or `vimeo` tag as the built-in providers write them,
 * played without tracking cookies; any other tag is drawn as a link
 */
export function embedFrame(tag: Markdown.Tag): string | undefined {
	let { id, start, hash } = tag.attributes;
	if (typeof id !== "string") return undefined;
	if (tag.name === "youtube") {
		let query = typeof start === "number" ? `?start=${start}` : "";
		return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}${query}`;
	}
	if (tag.name !== "vimeo") return undefined;
	let player = new URL(`https://player.vimeo.com/video/${encodeURIComponent(id)}`);
	if (typeof hash === "string") player.searchParams.set("h", hash);
	player.searchParams.set("dnt", "1");
	return player.href;
}

/** @returns An embed tag called `name` */
function embedTag(name: string, attributes: Markdown.Attributes): Markdown.Tag {
	return { type: "tag", name, attributes, children: [], position: NO_POSITION };
}

/** @returns The first provider's tag for `url`, or an `embed` of it when none claims it */
function tagFor(url: URL, providers: readonly EmbedProvider[]): Markdown.Tag {
	for (let provider of providers) {
		let matched = provider.match(url);
		if (matched) return embedTag(provider.name, { ...matched, url: url.href });
	}
	return embedTag("embed", { url: url.href });
}

/** @returns Whether the paste lands in a textblock with nothing in it */
function onEmptyLine({ state }: PasteContext): boolean {
	return runsAt(state.document, state.selection.focus.path).length === 0;
}

/**
 * An embed drawn whole: a field asking for the link while it has none, then its player, or
 * a link card for a link with no player.
 */
function embedView(
	node: Markdown.Block,
	context: NodeViewContext,
	frame: (tag: Markdown.Tag) => string | undefined,
	providers: readonly EmbedProvider[],
): NodeView {
	let tag = node as Markdown.Tag;
	let url = typeof tag.attributes.url === "string" ? tag.attributes.url : "";
	let dom = document.createElement("figure");
	dom.style.margin = "0";
	let parsed = URL.canParse(url) ? new URL(url) : undefined;
	let player = frame(tag);
	if (player) dom.append(playerFrame(player, url));
	else if (parsed) dom.append(linkCard(parsed));
	else dom.append(urlField(context, providers));
	return {
		dom,
		update: (next) => next.type === "tag" && next.name === tag.name && sameAttributes(next, tag),
	};
}

/** @returns Whether two tags hold the same attributes, so the drawn player still plays it */
function sameAttributes(a: Markdown.Tag, b: Markdown.Tag): boolean {
	return JSON.stringify(a.attributes) === JSON.stringify(b.attributes);
}

/** @returns A sandboxed frame playing `src`, sized to a video's proportions */
function playerFrame(src: string, title: string): HTMLIFrameElement {
	let player = document.createElement("iframe");
	player.src = src;
	player.title = title;
	player.loading = "lazy";
	player.allowFullscreen = true;
	player.setAttribute("sandbox", "allow-scripts allow-same-origin allow-presentation allow-popups");
	player.style.cssText = "display:block;width:100%;aspect-ratio:16/9;border:0";
	return player;
}

/** @returns A link to `url` that opens in a new tab, as an editor's click never follows it */
function linkCard(url: URL): HTMLAnchorElement {
	let link = document.createElement("a");
	link.href = url.href;
	link.textContent = url.href;
	link.target = "_blank";
	link.rel = "noopener noreferrer";
	return link;
}

/** @returns A field that turns the link it is given into the embed for it */
function urlField(context: NodeViewContext, providers: readonly EmbedProvider[]): HTMLInputElement {
	let field = document.createElement("input");
	field.type = "url";
	field.placeholder = "Paste a link…";
	field.setAttribute("aria-label", "Embed link");
	field.addEventListener("change", () => {
		let url = URL.parse(field.value);
		if (url?.protocol === "https:" || url?.protocol === "http:")
			context.replace(tagFor(url, providers));
	});
	return field;
}
