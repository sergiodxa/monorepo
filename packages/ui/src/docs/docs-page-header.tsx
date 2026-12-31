/**
 * The opening of every docs page in one order: breadcrumb trail, the page's `<h1>`, its
 * lead, an optional plan or role notice, then one quiet row with the last-updated date
 * and the page actions. Every string arrives as a prop, so a localized site fills it in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { mergeMix, raw } from "@sdxc/u/general";
import { container, flex, gap, hidden, items, vstack } from "@sdxc/u/layout";
import { at, atMax } from "@sdxc/u/responsive";
import { m, minIs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import {
	balance,
	font,
	leading,
	overflowWrap,
	pretty,
	text,
	tracking,
	weight,
} from "@sdxc/u/typography";

import { Breadcrumbs } from "../components/breadcrumbs.js";

/** Container the header measures; under 30rem the current crumb leaves the trail to the title. */
const HEADER_CONTAINER = "ui-docs-page-header";

/** The rule every running-text part of the header draws with: no outer margin. */
const FLUSH = m(0);

/**
 * Prop types for {@link DocsPageHeader} and its parts.
 */
export namespace DocsPageHeader {
	/** Native `<header>` attributes, with the header's parts as children. */
	export interface Props extends TagProps<"header"> {}

	/** Native `<nav>` attributes; `aria-label` names the landmark, such as "Breadcrumb". */
	export interface CrumbsProps extends Breadcrumbs.Props {}

	/** One step of the trail, with its label as children. */
	export interface CrumbProps extends Omit<Breadcrumbs.ItemProps, "children"> {
		/** The step's page; a step without one is a section with no page of its own. */
		href?: string;
		/**
		 * Marks the step as the page being read, `aria-current="page"` and unlinked; under 30rem
		 * of header width it hides, since the title names it, unless it is the only step.
		 */
		current?: boolean;
		children?: RemixNode;
	}

	/** Native `<h1>` attributes plus the face the page's name is set in. */
	export interface TitleProps extends TagProps<"h1"> {
		/** Sets the title in the monospace face, for a title that is a name a reader types. */
		mono?: boolean;
	}

	/** Native `<p>` attributes, with the lead as children. */
	export interface DescriptionProps extends TagProps<"p"> {}

	/** Native `<div>` attributes, with an `.Updated` line and page actions as children. */
	export interface MetaProps extends TagProps<"div"> {}

	/** Native `<p>` attributes, such as "Last updated" and a `<time>`. */
	export interface UpdatedProps extends TagProps<"p"> {}
}

/**
 * Renders the header, stacking the parts it is given 0.75rem apart in the order written.
 * Long names in the title or lead break inside the column, and the header measures its own
 * width, so the trail and title respond to the column rather than the screen.
 *
 * @param handle Runtime handle carrying the header's props.
 * @returns The render function producing the header's markup.
 * @example
 * <DocsPageHeader>
 * 	<DocsPageHeader.Crumbs aria-label="Breadcrumb">
 * 		<DocsPageHeader.Crumb href="/docs">Docs</DocsPageHeader.Crumb>
 * 		<DocsPageHeader.Crumb current>Alerts</DocsPageHeader.Crumb>
 * 	</DocsPageHeader.Crumbs>
 * 	<DocsPageHeader.Title>Alerts</DocsPageHeader.Title>
 * 	<DocsPageHeader.Description>Page the right person.</DocsPageHeader.Description>
 * </DocsPageHeader>
 */
export function DocsPageHeader(handle: Handle<DocsPageHeader.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<header
				{...rest}
				data-slot="docs-page-header"
				mix={mergeMix(
					[
						vstack({ gap: 3, align: "stretch" }),
						minIs(0),
						overflowWrap("break-word"),
						container(HEADER_CONTAINER),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The trail from the docs root to this page as a breadcrumb landmark whose steps wrap whole.
 *
 * @param handle Runtime handle carrying the landmark's props.
 * @returns The render function producing the trail.
 */
DocsPageHeader.Crumbs = function DocsPageHeaderCrumbs(handle: Handle<DocsPageHeader.CrumbsProps>) {
	return () => {
		let { children, ...rest } = handle.props;
		return (
			<Breadcrumbs {...rest}>
				<Breadcrumbs.List mix={[raw({ flexWrap: "wrap", rowGap: "0.25rem" })]}>
					{children}
				</Breadcrumbs.List>
			</Breadcrumbs>
		);
	};
};

/**
 * One step of the trail, kept on one line.
 *
 * @param handle Runtime handle carrying the step's props.
 * @returns The render function producing the step.
 */
DocsPageHeader.Crumb = function DocsPageHeaderCrumb(handle: Handle<DocsPageHeader.CrumbProps>) {
	return () => {
		let { children, current = false, href, mix, ...rest } = handle.props;
		return (
			<Breadcrumbs.Item
				{...rest}
				mix={mergeMix(
					[
						raw({ whiteSpace: "nowrap" }),
						/** The step before a trailing current one ends the trail once that one hides. */
						when(
							'&:has(+ :last-child [aria-current="page"])::after',
							atMax("29.9375rem", HEADER_CONTAINER, hidden()),
						),
						current
							? when("&:not(:first-child)", atMax("29.9375rem", HEADER_CONTAINER, hidden()))
							: [],
					],
					mix,
				)}
			>
				<Breadcrumbs.Link
					href={current ? undefined : href}
					aria-current={current ? "page" : undefined}
				>
					{children}
				</Breadcrumbs.Link>
			</Breadcrumbs.Item>
		);
	};
};

/**
 * The page's name as its `<h1>`, a size larger once the header is 48rem wide.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the title.
 */
DocsPageHeader.Title = function DocsPageHeaderTitle(handle: Handle<DocsPageHeader.TitleProps>) {
	return () => {
		let { children, mono = false, mix, ...rest } = handle.props;
		return (
			<h1
				{...rest}
				data-slot="docs-page-header-title"
				mix={mergeMix(
					[
						FLUSH,
						fg("neutral.emphasis"),
						weight("semibold"),
						leading(1.1),
						balance(),
						mono
							? [font("mono"), tracking("tight"), text("2xl")]
							: [tracking("-0.02em"), text("3xl")],
						at("48rem", HEADER_CONTAINER, text(mono ? "3xl" : "4xl")),
					],
					mix,
				)}
			>
				{children}
			</h1>
		);
	};
};

/**
 * The lead under the title.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the lead.
 */
DocsPageHeader.Description = function DocsPageHeaderDescription(
	handle: Handle<DocsPageHeader.DescriptionProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				{...rest}
				data-slot="docs-page-header-description"
				mix={mergeMix([FLUSH, text("lg"), leading("relaxed"), fg("neutral"), pretty()], mix)}
			/>
		);
	};
};

/**
 * The row under the lead, in small muted text, holding when the page changed and its
 * actions, wrapping on a narrow column.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row.
 */
DocsPageHeader.Meta = function DocsPageHeaderMeta(handle: Handle<DocsPageHeader.MetaProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="docs-page-header-meta"
				mix={mergeMix(
					[
						flex(),
						items("center"),
						gap(2, 4),
						raw({ flexWrap: "wrap" }),
						text("sm"),
						fg("neutral.muted"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * When the page last changed, written as the words and a `<time>`.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the line.
 * @example <DocsPageHeader.Updated>Last updated <time dateTime="2026-10-12">Oct 12, 2026</time></DocsPageHeader.Updated>
 */
DocsPageHeader.Updated = function DocsPageHeaderUpdated(
	handle: Handle<DocsPageHeader.UpdatedProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <p {...rest} data-slot="docs-page-header-updated" mix={mergeMix([FLUSH], mix)} />;
	};
};
