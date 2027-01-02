/**
 * An issue's description or a comment drawn from its Markdown: emphasis, code, links, lists and
 * quotes, Unicode `:name:` emoji, and `@person` mentions linked to that person's issues on the
 * issue's team. Text that fails to parse shows as written.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { emojis as CATALOG } from "@sdxc/emoji/catalog";
import { emojis } from "@sdxc/emoji/markdown";
import { Markdown } from "@sdxc/markdown";
import { toRemix } from "@sdxc/markdown/remix";
import { isFailure } from "@sdxc/result";
import { raw } from "@sdxc/u/general";

import { ME, PEOPLE, findPerson, href } from "./data";

/** Everyone the `@` suggestions offer: the studio, the signed-in person left out. */
export const MENTION_PEOPLE = PEOPLE.filter((person) => person.id !== ME).map((person) => ({
	handle: person.id,
	name: person.name,
	detail: person.email,
}));

/** The scheme a mention's link carries until the renderer turns it into a person's issues. */
const MENTION = "cairn-mention:";

/** Matches `@id` for anyone at the studio at a word's start, in any case, longest id first. */
const MENTION_PATTERN = new RegExp(
	`(^|[\\s(])@(${PEOPLE.map((person) => person.id)
		.sort((a, b) => b.length - a.length)
		.join("|")})\\b`,
	"gi",
);

/** Splits a text node around its mentions, each one a link the renderer draws as a chip. */
function mentions(node: Markdown.Text): Markdown.Inline[] {
	let parts: Markdown.Inline[] = [];
	let cursor = 0;
	for (let match of node.value.matchAll(MENTION_PATTERN)) {
		let start = (match.index ?? 0) + (match[1] ?? "").length;
		let id = (match[2] ?? "").toLowerCase();
		if (start > cursor) {
			parts.push({ type: "text", value: node.value.slice(cursor, start), position: node.position });
		}
		cursor = start + id.length + 1;
		parts.push({
			type: "link",
			href: `${MENTION}${id}`,
			children: [{ type: "text", value: id, position: node.position }],
			position: node.position,
		});
	}
	if (cursor === 0) return [node];
	if (cursor < node.value.length) {
		parts.push({ type: "text", value: node.value.slice(cursor), position: node.position });
	}
	return parts;
}

/** The props the Markdown renderer hands a link, plus the team a mention's issues are on. */
interface LinkProps {
	href: string;
	title?: string;
	children?: RemixNode;
}

/**
 * Draws a link: a mention as a tinted chip leading to the person's issues on `team`, any other
 * address as an external link that opens in a new tab.
 */
function linkFor(team: string) {
	return function IssueLink(handle: Handle<LinkProps>) {
		return () => {
			let { href: target, title, children } = handle.props;
			let person = target.startsWith(MENTION)
				? findPerson(target.slice(MENTION.length))
				: undefined;
			if (person !== undefined) {
				return (
					<a
						href={href(`team/${team}?assignee=${person.id}`)}
						title={person.name}
						data-mention={person.id}
						mix={[
							raw({
								paddingInline: "0.1875rem",
								borderRadius: "0.25rem",
								fontWeight: "600",
								textDecoration: "none",
								color: "var(--ui-brand-fg-emphasis)",
								backgroundColor: "var(--ui-brand-bg-tint)",
								"&:hover": { textDecoration: "underline" },
							}),
						]}
					>
						@{person.name}
					</a>
				);
			}
			return (
				<a
					href={target}
					title={title}
					target="_blank"
					rel="noopener noreferrer"
					mix={[
						raw({
							color: "var(--ui-brand-fg)",
							textDecoration: "underline",
							textDecorationThickness: "1px",
							textUnderlineOffset: "0.15em",
							overflowWrap: "anywhere",
						}),
					]}
				>
					{children}
				</a>
			);
		};
	};
}

/** Draws Markdown at the size a description or comment sets, spacing its blocks evenly. */
export function IssueText(handle: Handle<IssueText.Props>) {
	return () => {
		let { text, team, id, size = "comment" } = handle.props;
		let parsed = Markdown.parse(text);
		let body: RemixNode = text;
		if (!isFailure(parsed)) {
			let expanded = Markdown.walk(parsed.data.document, emojis(CATALOG));
			let walked = isFailure(expanded)
				? expanded
				: Markdown.walk(expanded.data, { text: (node) => mentions(node) });
			if (!isFailure(walked)) {
				body = toRemix(walked.data, {
					components: {
						link: linkFor(team) as unknown as (handle: Handle<never>) => () => RemixNode,
					},
				});
			}
		}
		let description = size === "description";
		return (
			<div
				id={id}
				data-issue-text=""
				mix={[
					raw({
						minInlineSize: "0",
						maxInlineSize: description ? "65ch" : undefined,
						fontSize: description ? "0.9375rem" : "0.875rem",
						lineHeight: description ? "1.5rem" : "1.375rem",
						color: "var(--ui-neutral-fg)",
						overflowWrap: "anywhere",
						"& p, & ul, & ol, & blockquote, & pre": { marginBlock: "0 0.5rem" },
						"& > :last-child, & > :last-child > :last-child": { marginBlockEnd: "0" },
						"& ul, & ol": { paddingInlineStart: "1.25rem" },
						"& li > p": { marginBlock: "0" },
						"& ul": { listStyle: "disc" },
						"& ol": { listStyle: "decimal" },
						"& blockquote": {
							marginInline: "0",
							paddingInlineStart: "0.75rem",
							borderInlineStart: "3px solid var(--ui-neutral-border-strong)",
							color: "var(--ui-neutral-fg-muted)",
						},
						"& :not(pre) > code": {
							fontSize: "0.8125em",
							paddingInline: "0.25rem",
							paddingBlock: "0.0625rem",
							borderRadius: "0.25rem",
							border: "1px solid var(--ui-neutral-border)",
							backgroundColor: "var(--ui-neutral-bg-tint)",
						},
						"& pre": { maxInlineSize: "100%", overflowX: "auto", fontSize: "0.8125rem" },
						"& strong": { fontWeight: "700" },
					}),
				]}
			>
				{body}
			</div>
		);
	};
}

export namespace IssueText {
	/** What to draw, and the team whose issue list a mention links into. */
	export interface Props {
		text: string;
		team: string;
		id?: string;
		/**
		 * `description` sets the larger reading size of an issue's body.
		 *
		 * @default "comment"
		 */
		size?: "description" | "comment";
	}
}
