/**
 * The opening of a package's entry page: the package as itself — the group it belongs to, its
 * name and pitch, where to start, the install line and what its site holds — filling the
 * screen below the header, so the first view of `/pkg/<name>` is the package and nothing else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { borderEdge, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { flexWrap, hidden, hstack, relative, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { m, maxIs } from "@sdxc/u/size";
import { before, when } from "@sdxc/u/state";
import { font, leading, text, textTransform, tracking, weight } from "@sdxc/u/typography";
import { Badge, Callout } from "@sdxc/ui";
import { InstallCommand } from "@sdxc/ui/docs";

import type { PackageDeprecation } from "~/resources/content/deprecated";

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

/** Wide enough to set the example beside the pitch rather than drop it. */
const WIDE = "(min-width: 64rem)";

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
		/** What to use instead, drawn where the install command goes for a package to move off. */
		deprecated?: PackageDeprecation;
		/** Specifiers the install strip offers, peers included. */
		packages: string[];
		/** The package manager the cookie last remembered. */
		manager: string | undefined;
		/** Where the Open menu and its markdown twin point. */
		markdownHref: string;
		markdownUrl: string;
		sourceUrl: string;
		/** The package in use, drawn beside the pitch on a wide screen and left to the README below it on a narrow one. */
		example?: RemixNode;
		/** The links a reader starts from, and the facts line under the install strip. */
		children?: RemixNode;
	}
}

/**
 * Renders the hero across the full width, its content on the page's gutters and centred in the
 * screen below the header where there is room; the page snaps between it and the hub.
 */
export default function PackageHero(handle: Handle<PackageHero.Props>) {
	return () => {
		let { children, deprecated, description, example, group, href, manager, name, packages } =
			handle.props;

		return (
			<header
				data-package-hero=""
				mix={[
					relative(),
					raw({ isolation: "isolate", overflow: "hidden" }),
					borderEdge("block-end", { width: 1, color: "neutral" }),
					gridTexture(),
					media(TALL, raw({ scrollSnapAlign: "start", scrollMarginBlockStart: HEADER_HEIGHT })),
					media(TALL, when(":root:has(&)", raw({ scrollSnapType: "y proximity" }))),
				]}
			>
				<div
					mix={[
						vstack({ gap: 6, align: "stretch", justify: "center" }),
						media(
							WIDE,
							raw({
								display: "grid",
								gridTemplateColumns: example
									? "minmax(0, 42rem) minmax(0, 1fr)"
									: "minmax(0, 42rem)",
								alignContent: "center",
								alignItems: "center",
								columnGap: "4rem",
							}),
						),
						raw({
							maxInlineSize: "88rem",
							marginInline: "auto",
							paddingInline: "1rem",
							paddingBlock: "3rem 4rem",
						}),
						media("(min-width: 48rem)", raw({ paddingInline: "1.5rem" })),
						media("(min-width: 64rem)", raw({ paddingInline: "2rem" })),
						media(TALL, raw({ minBlockSize: `calc(100svh - ${HEADER_HEIGHT})` })),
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

							{deprecated ? <Badge color="warning">Deprecated</Badge> : null}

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

						{deprecated ? (
							<Callout kind="warning">
								<Callout.Title>
									Use <code>{deprecated.replacement}</code> instead
								</Callout.Title>
								<p mix={[m(0)]}>{deprecated.reason}</p>
							</Callout>
						) : (
							<InstallCommand
								packages={packages}
								persist="local"
								selected={manager}
								labels={CODE_LABELS}
								aria-label={REMEMBERED_TABS[PACKAGE_MANAGER_KEY].label}
							>
								{TERMINAL_TITLE}
							</InstallCommand>
						)}

						{children}

						<div mix={[hstack({ gap: 3, align: "center" }), flexWrap()]}>
							<PageActions
								markdownHref={handle.props.markdownHref}
								markdownUrl={handle.props.markdownUrl}
								sourceUrl={handle.props.sourceUrl}
							/>
						</div>
					</div>

					{example ? (
						<div
							data-package-example=""
							mix={[hidden(), media(WIDE, raw({ display: "block", minInlineSize: 0 }))]}
						>
							{example}
						</div>
					) : null}
				</div>
			</header>
		);
	};
}

/**
 * The faint grid the hero sits on, fading out from its top-left corner, so the opening shares
 * the landing's texture across the full width while the docs below read on plain ground.
 */
function gridTexture() {
	return before(
		raw({
			content: '""',
			position: "absolute",
			inset: 0,
			zIndex: -1,
			backgroundImage:
				"linear-gradient(to right, var(--ui-neutral-border) 1px, transparent 1px), linear-gradient(to bottom, var(--ui-neutral-border) 1px, transparent 1px)",
			backgroundSize: "3rem 3rem",
			opacity: 0.45,
			maskImage: "radial-gradient(80% 100% at 20% 0%, black, transparent 75%)",
			WebkitMaskImage: "radial-gradient(80% 100% at 20% 0%, black, transparent 75%)",
			pointerEvents: "none",
		}),
	);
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
