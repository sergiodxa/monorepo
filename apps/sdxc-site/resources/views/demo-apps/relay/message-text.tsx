/**
 * A Relay message's body drawn from its Markdown: emphasis, code, links, lists and quotes, at
 * the reading size of a support conversation. Text that fails to parse shows as written, so a
 * reply always reaches the screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { Markdown } from "@sdxc/markdown";
import { toRemix } from "@sdxc/markdown/remix";
import { isFailure } from "@sdxc/result";
import { raw } from "@sdxc/u/general";

/** The props the Markdown renderer hands a link. */
interface LinkProps {
	href: string;
	title?: string;
	children?: RemixNode;
}

/** A link in a message opens in a new tab, so the conversation stays where the reader left it. */
function MessageLink(handle: Handle<LinkProps>) {
	return () => {
		let { href, title, children } = handle.props;
		return (
			<a
				href={href}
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
}

/** Draws one message's Markdown, its blocks spaced evenly with none after the last. */
export function MessageText(handle: Handle<{ text: string }>) {
	return () => {
		let { text } = handle.props;
		let parsed = Markdown.parse(text);
		let body: RemixNode = text;
		if (!isFailure(parsed)) {
			body = toRemix(parsed.data.document, {
				components: {
					link: MessageLink as unknown as (handle: Handle<never>) => () => RemixNode,
				},
			});
		}
		return (
			<div
				data-message-text=""
				mix={[
					raw({
						minInlineSize: "0",
						fontSize: "0.875rem",
						lineHeight: "1.625",
						color: "var(--ui-neutral-fg-emphasis)",
						overflowWrap: "anywhere",
						"& p, & ul, & ol, & blockquote, & pre": { marginBlock: "0 0.5rem" },
						"& > :last-child, & > :last-child > :last-child": { marginBlockEnd: "0" },
						"& ul, & ol": { paddingInlineStart: "1.25rem" },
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
