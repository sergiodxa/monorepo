/**
 * A navigation landmark for moving between pages of results, composing a
 * `<nav>` root, an `<ul>` list, and `<li>` items around two interactive
 * parts: {@link Pagination.Link} for page-number destinations and
 * {@link Pagination.Button} for previous/next controls. The active page reads
 * straight from the native `aria-current` attribute a consumer sets while
 * rendering the current page's link server-side, with no client-tracked
 * route state anywhere in this module.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { bg, fg, outline } from "@sdxc/u/color";
import { opacity, rounded } from "@sdxc/u/effects";
import { cursor, listStyle, pointerEvents, mergeMix } from "@sdxc/u/general";
import { flex, gap, inlineFlex, items, justify } from "@sdxc/u/layout";
import { bs, m, minIs, p, pi } from "@sdxc/u/size";
import { active, hover, when } from "@sdxc/u/state";
import { tabularNums, text, textDecoration, weight } from "@sdxc/u/typography";

import type { LinkPrefetch } from "../utils/link-prefetch.js";

import { interactiveTransition } from "../styles/interactive-transition.js";
import { prefetchAttribute, rendersPrefetchHint } from "../utils/link-prefetch.js";
import {
	warnIfNoAccessibleLabel,
	warnIfNoAccessibleName,
} from "../utils/warn-if-no-accessible-name.js";

/**
 * `type` given to a {@link Pagination.Button} carrying an Invoker Command, for
 * which the platform accepts no other value.
 */
const INVOKER_TYPE = "button";

/** Prefetch mode {@link Pagination.Link} falls back to when `prefetch` is omitted. */
const DEFAULT_PREFETCH: Pagination.Prefetch = "none";

/**
 * Prop types for {@link Pagination} and its compound parts.
 */
export namespace Pagination {
	/**
	 * Every native `<nav>` attribute, unchanged, plus the `mix` passthrough.
	 */
	export interface Props extends TagProps<"nav"> {}

	/**
	 * Every native `<ul>` attribute, unchanged, plus the `mix` passthrough.
	 */
	export interface ListProps extends TagProps<"ul"> {}

	/**
	 * Every native `<li>` attribute, unchanged, plus the `mix` passthrough.
	 */
	export interface ItemProps extends TagProps<"li"> {}

	/**
	 * When a {@link Pagination.Link}'s destination starts loading, the same
	 * modes every link component in this library accepts.
	 */
	export type Prefetch = LinkPrefetch;

	/**
	 * Every native `<a>` attribute, plus `prefetch` and the `mix` passthrough. A
	 * type alias rather than an interface, since native anchor props resolve
	 * through a conditional type an `interface extends` clause can't extend.
	 */
	export type LinkProps = TagProps<"a"> & {
		/**
		 * `"intent"`/`"viewport"` write `data-rmx-prefetch`; `"render"` adds a `<link rel="prefetch">`
		 * that also serves full-document navigations. The next-page link suits `"render"` or
		 * `"intent"`. Defaults to {@link DEFAULT_PREFETCH}.
		 */
		prefetch?: Prefetch;
	};

	/**
	 * Every native `<button>` attribute, unchanged, plus the `mix` passthrough.
	 */
	export interface ButtonProps extends TagProps<"button"> {}
}

/**
 * Renders the pagination's `<nav>` root, laying its single {@link
 * Pagination.List} child out as a centered row. In dev mode, a root missing
 * `aria-label`/`aria-labelledby` logs a `console.warn` for assistive tech.
 *
 * @param handle Runtime handle carrying the host `<nav>`'s props.
 * @returns The render function producing the navigation landmark's markup.
 * @example
 * <Pagination aria-label={t("pagination.label")}>
 * 	<Pagination.List>
 * 		<Pagination.Item>
 * 			<Pagination.Link href="?page=1" aria-current="page">1</Pagination.Link>
 * 		</Pagination.Item>
 * 	</Pagination.List>
 * </Pagination>
 */
export function Pagination(handle: Handle<Pagination.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		warnIfNoAccessibleLabel(
			handle.props,
			'Pagination: needs an "aria-label" or "aria-labelledby" identifying which set of results it paginates for assistive technology.',
		);

		return <nav {...rest} data-slot="pagination" mix={mergeMix([flex(), items("center")], mix)} />;
	};
}

/**
 * Renders the pagination's `<ul>` list, resetting native list markers and
 * spacing and laying {@link Pagination.Item} children out as a centered row
 * with a small gap between them.
 *
 * @param handle Runtime handle carrying the host `<ul>`'s props.
 * @returns The render function producing the list's markup.
 * @example
 * <Pagination.List>
 * 	<Pagination.Item>
 * 		<Pagination.Link href="?page=1" aria-current="page">1</Pagination.Link>
 * 	</Pagination.Item>
 * 	<Pagination.Item>
 * 		<Pagination.Link href="?page=2">2</Pagination.Link>
 * 	</Pagination.Item>
 * </Pagination.List>
 */
Pagination.List = function PaginationList(handle: Handle<Pagination.ListProps>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<ul
				{...rest}
				data-slot="list"
				mix={mergeMix([flex(), items("center"), gap("0.25rem"), m("0"), p("0"), listStyle()], mix)}
			/>
		);
	};
};

/**
 * Renders a single `<li>` wrapping one {@link Pagination.Link} or
 * {@link Pagination.Button}, centering its content — this element carries no
 * visual styling of its own beyond the layout needed to hold its child.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the item's markup.
 * @example
 * <Pagination.Item>
 * 	<Pagination.Link href="?page=3">3</Pagination.Link>
 * </Pagination.Item>
 */
Pagination.Item = function PaginationItem(handle: Handle<Pagination.ItemProps>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return <li {...rest} data-slot="item" mix={mergeMix([flex(), items("center")], mix)} />;
	};
};

/**
 * Renders a page-number destination as a native `<a>`, followed by its
 * `<link rel="prefetch">` when `prefetch="render"`. `aria-current="page"` fills
 * it with the active-page treatment; `aria-disabled="true"` mutes it.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the link's markup.
 * @example
 * <Pagination.Link href="?page=6" prefetch="render">6</Pagination.Link>
 * @example
 * <Pagination.Link href="?page=5" aria-current="page">5</Pagination.Link>
 * @example
 * <Pagination.Link aria-disabled="true">…</Pagination.Link>
 */
Pagination.Link = function PaginationLink(handle: Handle<Pagination.LinkProps>) {
	return () => {
		let { prefetch, mix, ...rest } = handle.props;
		let resolvedPrefetch = prefetch ?? DEFAULT_PREFETCH;

		let anchor = (
			<a
				data-rmx-prefetch={prefetchAttribute(resolvedPrefetch)}
				{...rest}
				data-slot="link"
				mix={mergeMix(
					[
						interactiveTransition(),
						inlineFlex(),
						items("center"),
						justify("center"),
						bs("var(--ui-pagination-control-size, 2.25rem)"),
						minIs("var(--ui-pagination-control-size, 2.25rem)"),
						rounded("md"),
						pi("0.75rem"),
						weight(500),
						fg("neutral"),
						hover([bg("neutral.bg-tint-hover"), fg("neutral.emphasis")]),
						when('&[aria-current]:not([aria-current="false"])', [
							bg("brand.solid"),
							fg("brand.onSolid"),
						]),
						when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
						when('&[aria-disabled="true"]', opacity(50)),
						text("sm"),
						tabularNums(),
						textDecoration("none"),
						when('&[aria-disabled="true"]', [cursor("not-allowed"), pointerEvents()]),
					],
					mix,
				)}
			/>
		);

		if (!rendersPrefetchHint(resolvedPrefetch, rest.href)) return anchor;

		return (
			<>
				{anchor}
				<link rel="prefetch" href={rest.href} />
			</>
		);
	};
};

/**
 * Renders a previous/next control as a native `<button>`. A control with
 * `command`/`commandfor` renders `type="button"` first, since the platform's
 * ambiguity check can't see a `type` written after those attributes.
 *
 * @param handle Runtime handle carrying the host `<button>`'s props.
 * @returns The render function producing the control's markup.
 * @example
 * <Pagination.Button aria-label={t("pagination.previous")} disabled={!hasPreviousPage}>
 * 	<ChevronLeftIcon aria-hidden />
 * </Pagination.Button>
 * @example
 * <Pagination.Button aria-label={t("pagination.next")} disabled={!hasNextPage}>
 * 	<ChevronRightIcon aria-hidden />
 * </Pagination.Button>
 */
Pagination.Button = function PaginationButton(handle: Handle<Pagination.ButtonProps>) {
	return () => {
		let { type, children, mix, ...rest } = handle.props;
		let isInvoker = rest.command !== undefined || rest.commandfor !== undefined;
		let resolvedType = type ?? (isInvoker ? INVOKER_TYPE : undefined);

		warnIfNoAccessibleName(
			handle.props,
			children,
			'Pagination.Button: an icon-only control needs an "aria-label" describing what it does — assistive technology has no accessible text to announce otherwise.',
		);

		return (
			<button
				type={resolvedType}
				{...rest}
				data-slot="button"
				mix={mergeMix(
					[
						interactiveTransition(),
						inlineFlex(),
						items("center"),
						justify("center"),
						bs("var(--ui-pagination-control-size, 2.25rem)"),
						minIs("var(--ui-pagination-control-size, 2.25rem)"),
						rounded("md"),
						pi("0.75rem"),
						weight(500),
						fg("neutral"),
						hover([bg("neutral.bg-tint-hover"), fg("neutral.emphasis")]),
						active(bg("neutral.bg-tint-pressed")),
						when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
						when("&:disabled", opacity(50)),
						text("sm"),
						tabularNums(),
						when("&:disabled", cursor("not-allowed")),
					],
					mix,
				)}
			>
				{children}
			</button>
		);
	};
};
