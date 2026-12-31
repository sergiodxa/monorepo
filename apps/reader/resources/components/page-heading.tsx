/**
 * The header of a signed-in page: the page's own name and what sits on its line, from a badge
 * saying something is wrong to the controls that act on what the name stands for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";
import { textDecoration } from "@sdxc/u/typography";
import { PageHeader } from "@sdxc/ui/app/page-header";

import OutboundMark from "~/resources/views/outbound-mark";

export namespace PageHeading {
	/** Where a heading points when the thing it names lives outside the app. */
	export interface HeadingLink {
		href: string;
		/**
		 * What following the heading does, since the heading's own words name the thing and
		 * not the trip. It reaches a screen reader beside the heading text and a pointer
		 * through the tooltip `title` gives.
		 */
		label: string;
	}

	export interface Props {
		/** The page's own name, which the header carries. */
		heading: string;
		/** Where that name leads, for a page whose subject has a home of its own. */
		headingLink?: HeadingLink;
		/** One line under the heading, saying what the page holds. */
		description?: RemixNode;
		/** The page this one sits under, linked above the heading. */
		parent?: { href: string; label: string };
		/** A badge after the heading, such as a feed whose last checks failed. */
		status?: RemixNode;
		/** Views of the page, each one a URL, drawn as tabs under the heading. */
		tabs?: Array<{ href: string; label: string; count?: number; current?: boolean }>;
		/** Names the tabs for anyone listening. */
		tabsLabel?: string;
		/** The one action the page is for, drawn last in the header. */
		primaryAction?: RemixNode;
		/**
		 * Controls acting on what the header names, laid out in a row at the end of its line.
		 * Each one says in a mark what it says in words on a screen with the room for both.
		 */
		actions?: RemixNode;
	}
}

/**
 * Puts the badge on a line of its own under the name while the pane is narrow, so a badge
 * saying a whole sentence leaves the name the header's width.
 */
function statusBelow() {
	return raw({
		"@container ui-app-content (max-width: 44rem)": {
			"&:not(#\\#)": { gridColumn: "1 / -2", marginInlineStart: "0", minInlineSize: "0" },
		},
	});
}

/** Renders the header, each of its lines drawn only for a page that has something to put there. */
export default function PageHeading(handle: Handle<PageHeading.Props>) {
	return () => {
		let {
			actions,
			description,
			heading,
			headingLink,
			parent,
			primaryAction,
			status,
			tabs,
			tabsLabel,
		} = handle.props;

		let title = headingLink ? (
			/**
			 * The page's own name carries its subject off to the site behind it, so the obvious
			 * words are the ones worth clicking. It keeps the heading's colour.
			 */
			<a
				href={headingLink.href}
				target="_blank"
				rel="noopener noreferrer"
				title={headingLink.label}
				mix={[
					raw({ display: "inline-flex", alignItems: "center", gap: "0.5rem", minInlineSize: "0" }),
					raw({ color: "inherit" }),
					textDecoration("none"),
					when("&:hover", textDecoration("underline")),
				]}
			>
				<span>{heading}</span>
				<span mix={[visuallyHidden()]}>{headingLink.label}</span>
				<OutboundMark />
			</a>
		) : (
			heading
		);

		return (
			<PageHeader>
				{parent ? <PageHeader.Parent href={parent.href}>{parent.label}</PageHeader.Parent> : null}
				<PageHeader.Title>{title}</PageHeader.Title>
				{status ? <PageHeader.Status mix={[statusBelow()]}>{status}</PageHeader.Status> : null}
				{actions || primaryAction ? (
					<PageHeader.Actions>
						{actions}
						{primaryAction}
					</PageHeader.Actions>
				) : null}
				{description ? <PageHeader.Description>{description}</PageHeader.Description> : null}
				{tabs && tabs.length > 0 ? (
					<PageHeader.Tabs aria-label={tabsLabel}>
						{tabs.map((tab) => (
							<PageHeader.Tab href={tab.href} count={tab.count} current={tab.current}>
								{tab.label}
							</PageHeader.Tab>
						))}
					</PageHeader.Tabs>
				) : null}
			</PageHeader>
		);
	};
}
