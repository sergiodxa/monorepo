/**
 * Draws the bodies of Delta's issues, pull requests and comments: Markdown whose `#number`
 * and `@handle` link the way GitHub's do, lists, and citations of real lines, each quoted from
 * the deployed file with a link that paints the range, or marked Outdated once it moved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hunk } from "@sdxc/diff";
import type { Handle } from "remix/component";

import { FileCodeIcon } from "@sdxc/icons";
import { Markdown } from "@sdxc/markdown";
import { crossReferences, github } from "@sdxc/markdown/plugin/cross-references";
import { toRemix } from "@sdxc/markdown/remix";
import { isFailure } from "@sdxc/result";
import { raw } from "@sdxc/u/general";
import { Badge } from "@sdxc/ui";
import { Diff } from "@sdxc/ui/app/diff";

import type { DeltaAnchor } from "~/app/services/delta/source";

import { languageOf } from "~/app/services/delta/source";

import type { Block } from "./seed/issues";

import { commitHref, fileHref, href, ORG, REPO, REPOSITORY, shortSha } from "./data";
import { COPY, DIFF_FILE_LABELS } from "./labels";
import { findPerson } from "./seed/people";

/**
 * The references a body links: `#number` for issues and pull requests, `@handle` for people
 * and SHAs for commits. A comment box builds the same syntax from {@link REPOSITORY}, so what
 * it highlights is what the page links.
 */
export const REFERENCE_SYNTAX = [github({ repository: REPOSITORY })] as const;

/** @returns Whether a reference's repository is Delta's own */
function isOwn(reference: { owner?: string; repo?: string }): boolean {
	return reference.owner === ORG && reference.repo === REPO;
}

/** What a body needs to cite code and link references. */
export interface CiteContext {
	/** Every anchor as the build resolved it. */
	anchors: Readonly<Record<string, DeltaAnchor>>;
	/** Each file's lines at the deployed commit, by path. */
	lines: (path: string) => readonly string[] | undefined;
	/** The address a `#number` links to, or `undefined` for a number with no page. */
	refHref: (number: number) => string | undefined;
}

/** A citation's link: the file with its lines painted, scrolled to the first one. */
export function citeHref(path: string, start: number, end: number): string {
	let range = start === end ? `${start}` : `${start}-${end}`;
	return `${fileHref(path, { query: `L=${range}` })}#L${start}`;
}

/** Lines as one hunk of unchanged context, so they draw as a small code table. */
function contextHunk(lines: readonly string[], start: number): Hunk {
	return {
		oldStart: start,
		oldLines: lines.length,
		newStart: start,
		newLines: lines.length,
		lines: lines.map((text, index) => ({
			kind: "context",
			old: start + index,
			new: start + index,
			text,
		})),
	};
}

namespace Citation {
	export interface Props {
		id: string;
		context: CiteContext;
	}
}

/**
 * Renders one citation as a quoted block: the path and its range, linked to the file with the
 * range painted, over the lines themselves. An anchor whose lines changed shows the code it was
 * written against, marked Outdated and linked to that commit.
 */
export function Citation(handle: Handle<Citation.Props>) {
	return () => {
		let { context, id } = handle.props;
		let anchor = context.anchors[id];
		if (anchor === undefined) return null;
		let current = anchor.status === "current";
		let start = anchor.start ?? 1;
		let lines =
			anchor.status === "current"
				? (context.lines(anchor.path) ?? []).slice(anchor.start - 1, anchor.end)
				: (anchor.excerpt ?? []);
		let sha = anchor.status === "outdated" ? anchor.sha : undefined;
		let end = start + Math.max(lines.length, 1) - 1;
		let range = start === end ? COPY.cite.line(start) : COPY.cite.lines(start, end);
		let link = current ? citeHref(anchor.path, start, end) : undefined;
		return (
			<figure
				data-slot="delta-citation"
				data-anchor={id}
				data-status={anchor.status}
				mix={[
					raw({
						margin: 0,
						border: "1px solid var(--ui-neutral-border)",
						borderRadius: "var(--ui-radius-lg)",
						overflow: "clip",
						backgroundColor: "var(--ui-bg, Canvas)",
						"& [data-slot='diff-hunks'] tr[data-hunk] > td": { display: "none !important" },
					}),
				]}
			>
				<figcaption
					mix={[
						raw({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "center",
							gap: "0.375rem 0.5rem",
							padding: "0.5rem 0.75rem",
							borderBlockEnd: lines.length > 0 ? "1px solid var(--ui-neutral-border)" : "0",
							backgroundColor: "var(--ui-neutral-bg-tint)",
							fontSize: "0.75rem",
							color: "var(--ui-neutral-fg-muted)",
						}),
					]}
				>
					<FileCodeIcon size={14} aria-hidden="true" />
					{link === undefined ? (
						<span mix={[pathText()]}>{anchor.path}</span>
					) : (
						<a
							href={link}
							data-rmx-prefetch="intent"
							mix={[
								pathText(),
								raw({ textDecoration: "none", "&:hover": { textDecoration: "underline" } }),
							]}
						>
							{anchor.path}
						</a>
					)}
					<span>{range}</span>
					{current ? (
						<span>{COPY.cite.onMain}</span>
					) : (
						<>
							<Badge color="warning" variant="outline">
								{COPY.cite.outdated}
							</Badge>
							{sha === undefined ? null : (
								<a href={commitHref(sha)} mix={[raw({ fontFamily: "var(--ui-font-mono)" })]}>
									{COPY.cite.at(shortSha(sha))}
								</a>
							)}
						</>
					)}
				</figcaption>
				{lines.length === 0 ? null : (
					<Diff.Hunks
						path={anchor.path}
						hunks={[contextHunk(lines, start)]}
						language={languageOf(anchor.path)}
						anchored={false}
						labels={DIFF_FILE_LABELS}
					/>
				)}
			</figure>
		);
	};
}

/** A path in the citation's caption: monospace, emphasised. */
function pathText() {
	return raw({
		fontFamily: "var(--ui-font-mono)",
		fontWeight: 600,
		color: "var(--ui-neutral-fg-emphasis)",
		overflowWrap: "anywhere",
	});
}

namespace Prose {
	export interface Props {
		source: string;
		context: CiteContext;
	}
}

/**
 * Renders a piece of Markdown with `#number` linked to its issue or pull request, `@handle`
 * to the member's profile and a SHA to its commit; a reference with no page here stays as
 * written, and Markdown that will not parse shows as its text.
 */
function Prose(handle: Handle<Prose.Props>) {
	return () => {
		let { source, context } = handle.props;
		let parsed = Markdown.parse(source, { crossReferences: REFERENCE_SYNTAX });
		if (isFailure(parsed)) return <p>{source}</p>;
		let linked = Markdown.walk(
			parsed.data.document,
			crossReferences(REFERENCE_SYNTAX, {
				href: (reference) => {
					if (reference.kind === "user") {
						return findPerson(reference.name) ? href(`u/${reference.name}`) : undefined;
					}
					if (!isOwn(reference)) return undefined;
					if (reference.kind === "commit") return commitHref(reference.sha);
					return context.refHref(reference.number);
				},
			}),
		);
		if (isFailure(linked)) return <p>{source}</p>;
		return <>{toRemix(linked.data)}</>;
	};
}

namespace Body {
	export interface Props {
		blocks: readonly Block[];
		context: CiteContext;
	}
}

/** Renders a body's blocks as rendered Markdown would: paragraphs, lists and citations. */
export function Body(handle: Handle<Body.Props>) {
	return () => {
		let { blocks, context } = handle.props;
		return (
			<div
				data-slot="delta-body"
				mix={[
					raw({
						display: "grid",
						gap: "0.75rem",
						fontSize: "0.875rem",
						lineHeight: 1.6,
						color: "var(--ui-neutral-fg)",
						overflowWrap: "anywhere",
						"& p, & ul, & ol, & blockquote, & pre": { margin: 0 },
						"& li > p + p": { marginBlockStart: "0.5rem" },
						"& ul, & ol": { paddingInlineStart: "1.25rem" },
						"& ul": { listStyle: "disc" },
						"& ol": { listStyle: "decimal" },
						"& a": { color: "var(--ui-brand-fg, inherit)" },
						"& :not(pre) > code": {
							fontFamily: "var(--ui-font-mono)",
							fontSize: "0.8125em",
							padding: "0.1em 0.35em",
							borderRadius: "var(--ui-radius-md)",
							backgroundColor: "var(--ui-neutral-bg-tint)",
						},
						"& pre": {
							padding: "0.5rem 0.75rem",
							overflowX: "auto",
							borderRadius: "var(--ui-radius-md)",
							backgroundColor: "var(--ui-neutral-bg-tint)",
							fontFamily: "var(--ui-font-mono)",
							fontSize: "0.8125em",
						},
						"& blockquote": {
							paddingInlineStart: "0.75rem",
							borderInlineStart: "3px solid var(--ui-neutral-border)",
							color: "var(--ui-neutral-fg-muted)",
						},
					}),
				]}
			>
				{blocks.map((block) => {
					if (typeof block === "string") return <Prose source={block} context={context} />;
					if ("list" in block) {
						return (
							<ul>
								{block.list.map((item) => (
									<li>
										<Prose source={item} context={context} />
									</li>
								))}
							</ul>
						);
					}
					return <Citation id={block.cite} context={context} />;
				})}
			</div>
		);
	};
}
