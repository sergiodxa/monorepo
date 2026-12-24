/**
 * A picture of a place with markers that lead to pages. Each marker has a number the list below repeats, since
 * names over a picture cover it on a phone and nothing hovers there; a printed map keeps both.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { absolute, grid, items, relative } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { bs, is, m, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { tabularNums, text, textDecoration, weight } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui/link";

import type { LinkedPage } from "../scope.js";

import { ArticleScope } from "../scope.js";
import { safeURL } from "../urls.js";

/** A place on the picture and the page about it. */
export interface MapMarker {
	/** A page by name, as a link would write it. */
	page: string;
	/** Percent of the width, from the left. */
	x: number;
	/** Percent of the height, from the top. */
	y: number;
}

/** Types of {@link WikiMap}. */
export namespace WikiMap {
	/** The attributes of `<map src="/caves.png" alt="The caves" markers={[…]} />`. */
	export interface Props {
		src: string;
		alt: string;
		markers: MapMarker[];
		children?: RemixNode;
	}
}

/** A marker with what its link says and where it leads. */
interface Pin extends LinkedPage {
	/** Percent of the width, from the left. */
	x: number;
	/** Percent of the height, from the top. */
	y: number;
	/** Counts from one, over the markers shown. */
	number: number;
	name: string;
	/** The name with what a screen reader is told of a page nobody has written. */
	label: string;
	current: boolean;
}

/**
 * Draws the picture, its markers and their names. A page marked as a spoiler has no marker, and one nobody has
 * written yet has a hollow one.
 */
export function WikiMap(handle: Handle<WikiMap.Props>) {
	return () => {
		let { alt, markers } = handle.props;
		let src = safeURL(handle.props.src);
		if (src === undefined) return null;

		let scope = handle.context.get(ArticleScope);
		let pins = markers
			.map((marker) => ({ ...marker, link: scope.link(marker.page) }))
			.filter(({ link }) => !link.page?.spoiler || link.page.slug === scope.slug)
			.map(({ link, page: written, x, y }, index): Pin => {
				let name = link.page?.title ?? written;
				let label = link.page ? name : `${name} (${scope.translate("link.missing")})`;
				let current = link.page?.slug === scope.slug;
				return { ...link, page: link.page, x, y, number: index + 1, name, label, current };
			});

		return (
			<figure
				role="group"
				aria-label={scope.translate("map.label")}
				data-wiki-map
				mix={[when("&&", raw({ marginInline: 0 }))]}
			>
				<div mix={[relative(), raw({ isolation: "isolate" })]}>
					<img
						src={src}
						alt={alt}
						loading="lazy"
						mix={[rounded("md"), raw({ display: "block", inlineSize: "100%" })]}
					/>
					{pins.length > 0 && (
						<ul mix={[m(0), when("&&", p(0)), when("&&", raw({ listStyleType: "none" }))]}>
							{pins.map((pin) => (
								<li key={pin.number} data-slot="wiki-map-marker" mix={[when("&&", m(0))]}>
									<Marker pin={pin} />
								</li>
							))}
						</ul>
					)}
				</div>
				{pins.length > 0 && <Names pins={pins} />}
			</figure>
		);
	};
}

/** The look of a number, on the picture and in the list. */
function Badge(handle: Handle<{ pin: Pin }>) {
	return () => {
		let { number, page, current } = handle.props.pin;
		return (
			<span
				aria-hidden="true"
				data-state={page === null ? "missing" : "page"}
				data-current={current ? "" : undefined}
				mix={[
					grid(),
					is("1.75rem"),
					bs("1.75rem"),
					rounded("full"),
					text("sm"),
					weight("semibold"),
					tabularNums(),
					raw({
						flex: "none",
						placeContent: "center",
						lineHeight: 1,
						border: "2px solid var(--ui-surface-raised)",
						backgroundColor: "var(--ui-brand-fg)",
						color: "var(--ui-surface-raised)",
						printColorAdjust: "exact",
					}),
					when("&[data-current]", raw({ backgroundColor: "var(--ui-neutral-fg-emphasis)" })),
					when(
						'&[data-state="missing"]',
						raw({
							border: "2px dashed var(--ui-danger-fg)",
							backgroundColor: "var(--ui-surface-raised)",
							color: "var(--ui-danger-fg)",
						}),
					),
				]}
			>
				{number}
			</span>
		);
	};
}

/** Where a name starts, so one near a side of the picture grows away from it. */
function sideOf(x: number): Record<string, string> {
	if (x < 33) return { left: "0" };
	if (x > 66) return { right: "0" };
	return { left: "50%", translate: "-50%" };
}

/**
 * A marker on the picture, which shows its name when pointed at or focused, towards the middle of the picture
 * so it is never cut off.
 */
function Marker(handle: Handle<{ pin: Pin }>) {
	return () => {
		let { pin } = handle.props;
		let across = sideOf(pin.x);
		let along = pin.y < 50 ? { top: "calc(100% + 0.25rem)" } : { bottom: "calc(100% + 0.25rem)" };

		return (
			<Link
				href={pin.href}
				rel={pin.page ? undefined : "nofollow"}
				lang={pin.page?.language}
				aria-label={pin.label}
				aria-current={pin.current ? "page" : undefined}
				data-wiki-marker
				mix={[
					absolute(),
					textDecoration("none"),
					rounded("full"),
					raw({ left: `${pin.x}%`, top: `${pin.y}%`, translate: "-50% -50%" }),
					media(
						"(pointer: coarse)",
						when("&::before", raw({ content: '""', position: "absolute", inset: "-0.5rem" })),
					),
					when("&:hover, &:focus-visible", raw({ zIndex: 1 })),
					when("&:not(:hover, :focus-visible) > [data-name]", raw({ display: "none" })),
				]}
			>
				<Badge pin={pin} />
				<span
					aria-hidden="true"
					data-name
					mix={[
						absolute(),
						rounded("md"),
						text("sm"),
						weight("medium"),
						raw({
							...across,
							...along,
							inlineSize: "max-content",
							maxInlineSize: "12rem",
							padding: "0.375rem 0.625rem",
							backgroundColor: "var(--ui-neutral-fg-emphasis)",
							color: "var(--ui-surface-raised)",
							lineHeight: 1.3,
							pointerEvents: "none",
						}),
					]}
				>
					{pin.name}
				</span>
			</Link>
		);
	};
}

/**
 * What each number names. Its links repeat the markers', so the keyboard and a screen reader meet each page
 * once, on the picture.
 */
function Names(handle: Handle<{ pins: Pin[] }>) {
	return () => (
		<ol
			aria-hidden="true"
			mix={[
				grid(),
				text("sm"),
				when("&&", p(0)),
				raw({
					gridTemplateColumns: "repeat(auto-fill, minmax(min(11rem, 100%), 1fr))",
					columnGap: "1rem",
					margin: "0.5rem 0 0",
				}),
				when("&&", raw({ listStyleType: "none" })),
			]}
		>
			{handle.props.pins.map((pin) => (
				<li key={pin.number} data-slot="wiki-map-name" mix={[when("&&", m(0))]}>
					<Link
						href={pin.href}
						tabIndex={-1}
						color={pin.page ? "brand" : "danger"}
						rel={pin.page ? undefined : "nofollow"}
						lang={pin.page?.language}
						mix={[
							grid(),
							items("center"),
							raw({
								gridTemplateColumns: "auto minmax(0, 1fr)",
								columnGap: "0.5rem",
								minBlockSize: "2.5rem",
							}),
							!pin.page && raw({ textDecorationStyle: "dashed" }),
							pin.current && [fg("neutral.emphasis"), weight("semibold"), textDecoration("none")],
						]}
					>
						<Badge pin={pin} />
						{pin.name}
					</Link>
				</li>
			))}
		</ol>
	);
}
