/**
 * Links to other pages of the wiki: `[[Page]]` in prose and the `item` tag, which adds the page's
 * icon. A link to a page nobody has written looks different and says so to a screen reader.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { raw } from "@sdxc/u/general";
import { inlineFlex, items } from "@sdxc/u/layout";
import { bs, is } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { Link } from "@sdxc/ui/link";

import { ArticleScope } from "../scope.js";
import { safeURL } from "../urls.js";

/** Types of {@link PageLink}. */
export namespace PageLink {
	/** The page as the source names it, and what the link shows. */
	export interface Props {
		target: string;
		children?: RemixNode;
	}
}

/** Links a page by name. A missing one is red and dashed, so it reads apart without color too. */
export function PageLink(handle: Handle<PageLink.Props>) {
	return () => {
		let { target, children } = handle.props;
		let scope = handle.context.get(ArticleScope);
		let { href, page } = scope.link(target);

		if (page) {
			return (
				<Link href={href} data-wiki-link="page">
					{children}
				</Link>
			);
		}

		return (
			<Link
				href={href}
				color="danger"
				rel="nofollow"
				data-wiki-link="missing"
				mix={[when("&[data-wiki-link]", raw({ textDecorationStyle: "dashed" }))]}
			>
				{children}
				<span mix={[visuallyHidden()]}>{` (${scope.translate("link.missing")})`}</span>
			</Link>
		);
	};
}

/** Types of {@link WikiLink}. */
export namespace WikiLink {
	/** A `[[target|label]]` as the parser read it. */
	export interface Props {
		fields: { target?: string | number; label?: string | number };
		children?: RemixNode;
	}
}

/** Draws a `[[wiki link]]` of the text. */
export function WikiLink(handle: Handle<WikiLink.Props>) {
	return () => {
		let { target = "", label = target } = handle.props.fields;
		return <PageLink target={String(target)}>{String(label)}</PageLink>;
	};
}

/** Types of {@link Item}. */
export namespace Item {
	/** The attributes of `<item page="Iron sword" />`. */
	export interface Props {
		page: string;
		/** @default the page's title */
		label?: string;
		/** Whether the tag stands on a line of its own, among paragraphs. */
		paragraph?: boolean;
		children?: RemixNode;
	}
}

/** A link to a page beside its icon, as lists of materials and drops show them. */
export function Item(handle: Handle<Item.Props>) {
	return () => {
		let { page: target, label, paragraph } = handle.props;
		let { page } = handle.context.get(ArticleScope).link(target);
		let icon = page?.icon === undefined ? undefined : safeURL(page.icon);

		let link = (
			<span
				data-wiki-item
				mix={[
					inlineFlex(),
					items("center"),
					raw({ columnGap: "0.3em", verticalAlign: "bottom", maxInlineSize: "100%" }),
				]}
			>
				{icon && (
					<img
						src={icon}
						alt=""
						loading="lazy"
						mix={[is("1.25em"), bs("1.25em"), raw({ objectFit: "contain", flex: "none" })]}
					/>
				)}
				<PageLink target={target}>{label ?? page?.title ?? target}</PageLink>
			</span>
		);

		return paragraph ? <p>{link}</p> : link;
	};
}
