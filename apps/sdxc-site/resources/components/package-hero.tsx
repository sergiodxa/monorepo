/**
 * The opening of a package's entry page: the package as itself — the group it belongs to, its
 * name and pitch, where to start, the install line and what its site holds — filling the
 * screen below the header, so the first view of `/pkg/<name>` is the package and nothing else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { m, maxIs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { font, leading, text, textTransform, tracking, weight } from "@sdxc/u/typography";
import { InstallCommand } from "@sdxc/ui/docs";

import { PACKAGE_MANAGER_KEY, REMEMBERED_TABS } from "~/app/services/remembered-tabs";
import { CODE_LABELS, TERMINAL_TITLE } from "~/resources/components/docs-labels";
import { EntrySummary, EntryTitle } from "~/resources/components/entry";
import PageActions from "~/resources/components/page-actions";

/**
 * The tall layout and the snap into the hub below it, for a screen wide enough and a reader
 * who has not asked for reduced motion. The snap is `proximity`, so it lands once at the hub
 * and leaves find-in-page and anchors alone.
 */
const TALL =
	"(min-width: 48rem) and (min-height: 36rem) and (prefers-reduced-motion: no-preference)";

/** The header's 4rem bar and 1px rule, which the hero fills the screen below. */
const HEADER_HEIGHT = "calc(4rem + 1px)";

namespace PackageHero {
	export interface Props {
		/** The taxonomy group the package is filed under, above its name. */
		group: string | undefined;
		/** The package name as npm publishes it. */
		name: string;
		/** The entry page's own address, which the title links as the entry's permalink. */
		href: string;
		/** One-line pitch for the package, drawn under the title. */
		description: string;
		/** Specifiers the install strip offers, peers included. */
		packages: string[];
		/** The package manager the cookie last remembered. */
		manager: string | undefined;
		/** Where the Open menu and its markdown twin point. */
		markdownHref: string;
		markdownUrl: string;
		sourceUrl: string;
		/** The links a reader starts from, and the facts line under the install strip. */
		children?: RemixNode;
	}
}

/**
 * Renders the hero, its content centered in the screen below the header where there is room;
 * while it is on the page, the page snaps between it and {@link PackageHero.Hub}.
 */
export default function PackageHero(handle: Handle<PackageHero.Props>) {
	return () => {
		let { children, description, group, href, manager, name, packages } = handle.props;

		return (
			<header
				data-package-hero=""
				mix={[
					vstack({ gap: 6, align: "stretch", justify: "center" }),
					raw({ paddingBlock: "1rem 3rem" }),
					media(
						TALL,
						raw({
							minBlockSize: `calc(100svh - ${HEADER_HEIGHT} - 4rem)`,
							scrollSnapAlign: "start",
							scrollMarginBlockStart: HEADER_HEIGHT,
						}),
					),
					media(TALL, when(":root:has(&)", raw({ scrollSnapType: "y proximity" }))),
				]}
			>
				<div mix={[vstack({ gap: 6, align: "stretch" }), maxIs("42rem")]}>
					<div mix={[vstack({ gap: 4, align: "start" })]}>
						{group ? (
							<p
								mix={[
									m(0),
									font("mono"),
									text("xs"),
									textTransform("uppercase"),
									tracking("widest"),
									fg("brand"),
								]}
							>
								[ {group} ]
							</p>
						) : null}

						<h1
							mix={[
								m(0),
								font("mono"),
								text("4xl"),
								weight("medium"),
								tracking("tight"),
								leading(1.05),
								fg("neutral.emphasis"),
								media("(min-width: 48rem)", text("5xl")),
							]}
						>
							<EntryTitle href={href}>{name}</EntryTitle>
						</h1>

						<p mix={[m(0), text("lg"), leading("relaxed"), fg("neutral")]}>
							<EntrySummary>{description}</EntrySummary>
						</p>
					</div>

					<InstallCommand
						packages={packages}
						persist="cookie"
						selected={manager}
						labels={CODE_LABELS}
						aria-label={REMEMBERED_TABS[PACKAGE_MANAGER_KEY].label}
					>
						{TERMINAL_TITLE}
					</InstallCommand>

					{children}

					<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
						<PageActions
							markdownHref={handle.props.markdownHref}
							markdownUrl={handle.props.markdownUrl}
							sourceUrl={handle.props.sourceUrl}
						/>
					</div>
				</div>
			</header>
		);
	};
}

/**
 * The hub the hero snaps into: the one other snap point, so a scroll from the hero lands once
 * at the hub and never between its sections.
 */
PackageHero.Hub = function PackageHeroHub(handle: Handle<{ id: string; children?: RemixNode }>) {
	return () => (
		<div
			id={handle.props.id}
			mix={[media(TALL, raw({ scrollSnapAlign: "start", scrollMarginBlockStart: HEADER_HEIGHT }))]}
		>
			{handle.props.children}
		</div>
	);
};
