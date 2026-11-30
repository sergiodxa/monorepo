/**
 * The frame every page of No. 9 Fennel Lane is drawn in: the house's palette and plaster
 * texture, a skip link, a conventional header naming every room, and a footer that is the
 * house's directory. Rooms add a plate with a lit floor plan showing where the visitor stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { SearchIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { focusVisible, hover } from "@sdxc/u/state";
import { text } from "@sdxc/u/typography";
import { DialogDismiss } from "@sdxc/ui";
import { SiteFooter, SiteHeader } from "@sdxc/ui/landing";

import type { PaletteScale } from "~/resources/components/demo-theme";
import type { RoomSlug } from "~/resources/views/demo-personal/fennel-lane/content";

import DemoTheme from "~/resources/components/demo-theme";
import { OWNER, room, ROOMS } from "~/resources/views/demo-personal/fennel-lane/content";
import {
	HOUSE_OUTLINE,
	ROOM_SHAPES,
	wallColour,
} from "~/resources/views/demo-personal/fennel-lane/house";
import routes from "~/routes/web";

/** Brick and terracotta at hue 38, the colour of the porch tiles and the front step. */
export const BRAND: PaletteScale = [
	"oklch(0.975 0.012 38)",
	"oklch(0.94 0.03 38)",
	"oklch(0.88 0.06 38)",
	"oklch(0.79 0.09 38)",
	"oklch(0.69 0.115 38)",
	"oklch(0.6 0.125 38)",
	"oklch(0.52 0.12 38)",
	"oklch(0.44 0.1 38)",
	"oklch(0.36 0.08 38)",
	"oklch(0.28 0.06 38)",
	"oklch(0.2 0.04 38)",
];

/** Lime-plaster neutrals, warm enough that the page reads as a wall rather than a screen. */
export const NEUTRAL: PaletteScale = [
	"oklch(0.975 0.01 80)",
	"oklch(0.95 0.015 80)",
	"oklch(0.9 0.02 78)",
	"oklch(0.82 0.022 75)",
	"oklch(0.7 0.022 72)",
	"oklch(0.58 0.022 70)",
	"oklch(0.48 0.02 68)",
	"oklch(0.4 0.018 65)",
	"oklch(0.31 0.015 62)",
	"oklch(0.23 0.012 60)",
	"oklch(0.17 0.01 60)",
];

/** A bookish serif for headings and reading, the reader's own where none of these is installed. */
export const SERIF =
	"'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif";

/** A humanist sans for labels, the drawing's annotations and the small print. */
export const SANS = "'Avenir Next', Avenir, 'Segoe UI', 'Helvetica Neue', system-ui, sans-serif";

/** A handwriting face for box labels and margin notes. */
export const HAND = "'Bradley Hand', 'Segoe Print', 'Chalkboard SE', 'Comic Neue', cursive";

/** The theme the house and its gallery miniature are drawn with. */
export const THEME = {
	brand: BRAND,
	neutral: NEUTRAL,
	tokens: {
		"--ui-font-sans": SANS,
		"--ui-font-display": SERIF,
		"--fl-serif": SERIF,
		"--fl-sans": SANS,
		"--fl-hand": HAND,
		"--ui-radius-md": "0.25rem",
		"--ui-radius-lg": "0.375rem",
		"--ui-landing-measure": "74rem",
		"--ui-filter-links-link-radius": "0.25rem",
	},
} as const;

/** The widest a page runs. */
export const PAGE_MAX = "74rem";

/** A faint plaster grain, drawn by an SVG noise filter so no image file is fetched. */
const GRAIN =
	"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.4 0 0 0 0 0.3 0 0 0 0 0.2 0 0 0 0.075 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

/** The pages the header names beside the rooms. */
export type ExtraPage = "changes" | "search";

namespace HouseFrame {
	export interface Props {
		href: (page?: string) => string;
		/** The room or page the visitor is in, marked current in the header. */
		current?: RoomSlug | ExtraPage;
		children: RemixNode;
	}
}

/** The whole page: theme, skip link, header, the page's own `<main>`, and the footer. */
export function HouseFrame(handle: Handle<HouseFrame.Props>) {
	return () => {
		let { children, current, href } = handle.props;
		return (
			<DemoTheme brand={THEME.brand} neutral={THEME.neutral} tokens={THEME.tokens}>
				<div
					mix={[
						vstack({ gap: 0, align: "stretch" }),
						raw({
							minBlockSize: "100dvh",
							backgroundColor: "var(--ui-bg)",
							backgroundImage: GRAIN,
							fontFamily: "var(--fl-sans)",
							"& :where(h1, h2, h3)": { fontFamily: "var(--fl-serif)", fontWeight: 500 },
							"& main [id]": { scrollMarginBlockStart: "5rem" },
						}),
					]}
				>
					<a
						href="#main"
						mix={[
							raw({
								position: "absolute",
								insetInlineStart: "1rem",
								insetBlockStart: "-4rem",
								zIndex: 50,
								padding: "0.5rem 1rem",
								backgroundColor: "var(--ui-neutral-bg-solid)",
								color: "var(--ui-neutral-fg-on-solid, white)",
								borderRadius: "0.25rem",
								"&:focus": { insetBlockStart: "1rem" },
							}),
						]}
					>
						Skip to the room
					</a>
					<SiteHeader
						id="fennel-lane-header"
						navLabel="Rooms of the house"
						menuLabel="Open the house plan"
						closeLabel="Close the house plan"
						collapseAt="xl"
						mix={[raw({ "--ui-landing-measure": PAGE_MAX })]}
					>
						<SiteHeader.Brand>
							<Nameplate href={href()} />
						</SiteHeader.Brand>
						<SiteHeader.Nav>
							{ROOMS.map((entry) => (
								<SiteHeader.Link
									href={href(entry.slug)}
									aria-current={current === entry.slug ? "page" : undefined}
								>
									{entry.name}
								</SiteHeader.Link>
							))}
							<SiteHeader.Link
								href={href("changes")}
								aria-current={current === "changes" ? "page" : undefined}
							>
								Logbook
							</SiteHeader.Link>
						</SiteHeader.Nav>
						<SiteHeader.Actions>
							<SiteHeader.Tools>
								<a
									href={href("search")}
									aria-label="Search the house"
									aria-current={current === "search" ? "page" : undefined}
									mix={[iconLink()]}
								>
									<SearchIcon size={18} aria-hidden="true" />
								</a>
							</SiteHeader.Tools>
						</SiteHeader.Actions>
						<SiteHeader.Sheet>
							<DialogDismiss />
						</SiteHeader.Sheet>
					</SiteHeader>
					<main id="main" tabIndex={-1} mix={[raw({ flex: "1 0 auto", outline: "none" })]}>
						{children}
					</main>
					<HouseFooter href={href} />
				</div>
			</DemoTheme>
		);
	};
}

/** The brass nameplate by the door, which takes the visitor home. */
function Nameplate(handle: Handle<{ href: string }>) {
	return () => (
		<a
			href={handle.props.href}
			mix={[
				hstack({ gap: 2.5, align: "center" }),
				raw({ textDecoration: "none", color: "var(--ui-neutral-fg-emphasis)" }),
			]}
		>
			<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true">
				<path
					d="M3 13 L14 4 L25 13"
					fill="none"
					stroke="var(--ui-color-brand-600)"
					stroke-width="2.4"
					stroke-linejoin="round"
					stroke-linecap="round"
				/>
				<path
					d="M6 12 V24 H22 V12"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linejoin="round"
				/>
				<rect x="11.5" y="16" width="5" height="8" fill="var(--ui-color-brand-600)" />
			</svg>
			<span mix={[vstack({ gap: 0 }), raw({ lineHeight: 1 })]}>
				<span
					mix={[
						raw({
							fontFamily: "var(--fl-sans)",
							fontSize: "0.68rem",
							letterSpacing: "0.18em",
							textTransform: "uppercase",
							color: "var(--ui-neutral-fg-muted)",
						}),
					]}
				>
					No. 9
				</span>
				<span
					mix={[raw({ fontFamily: "var(--fl-serif)", fontSize: "1.2rem", fontStyle: "italic" })]}
				>
					Fennel Lane
				</span>
			</span>
		</a>
	);
}

/** A square, thumb-sized link around one icon. */
function iconLink() {
	return [
		hstack({ align: "center", justify: "center" }),
		raw({ inlineSize: "2.75rem", blockSize: "2.75rem", borderRadius: "0.25rem" }),
		fg("neutral"),
		hover([fg("neutral.emphasis"), raw({ backgroundColor: "var(--ui-neutral-bg-tint-hover)" })]),
		focusVisible(raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" })),
	];
}

/** The footer as the house's directory: every room by floor, ways to find things, and the door. */
function HouseFooter(handle: Handle<{ href: (page?: string) => string }>) {
	return () => {
		let { href } = handle.props;
		let columns = [
			{
				title: "Upstairs",
				links: (["attic", "study", "gallery"] as const).map((slug) => ({
					label: room(slug).name,
					href: href(slug),
				})),
			},
			{
				title: "Downstairs & out",
				links: (["porch", "kitchen", "garden", "workshop"] as const).map((slug) => ({
					label: room(slug).name,
					href: href(slug),
				})),
			},
			{
				title: "Find your way",
				links: [
					{ label: "The logbook", href: href("changes") },
					{ label: "Search the house", href: href("search") },
					{ label: "What I'm doing now", href: href("porch/now") },
					{ label: "Sign the guestbook", href: href("porch/guestbook") },
				],
			},
		];
		return (
			<SiteFooter ruled mix={[raw({ "--ui-landing-measure": PAGE_MAX })]}>
				<SiteFooter.Label>The house directory</SiteFooter.Label>
				<SiteFooter.Brand>
					<SiteFooter.Mark>
						<Nameplate href={href()} />
					</SiteFooter.Mark>
					<SiteFooter.Tagline>
						The home of {OWNER.name}. {OWNER.line}
					</SiteFooter.Tagline>
				</SiteFooter.Brand>
				<SiteFooter.Columns>
					{columns.map((column) => (
						<SiteFooter.Column>
							<SiteFooter.ColumnTitle>{column.title}</SiteFooter.ColumnTitle>
							<SiteFooter.ColumnList>
								{column.links.map((link) => (
									<SiteFooter.ColumnLink href={link.href}>{link.label}</SiteFooter.ColumnLink>
								))}
							</SiteFooter.ColumnList>
						</SiteFooter.Column>
					))}
				</SiteFooter.Columns>
				<SiteFooter.Bottom>
					<SiteFooter.Legal>
						<span mix={[text("sm"), fg("neutral.muted")]}>
							An invented house and an invented owner,{" "}
							<a
								href={routes.showcase.show.href({ slug: "fennel-lane" })}
								mix={[fg("inherit"), media("(hover: hover)", hover(fg("neutral.emphasis")))]}
							>
								a demo built with @sdxc/ui
							</a>
							. Drawn by hand in SVG; no lights were harmed.
						</span>
					</SiteFooter.Legal>
				</SiteFooter.Bottom>
			</SiteFooter>
		);
	};
}

/**
 * The custom properties a room's pages are coloured from: its wall, a pale wash, an ink for
 * text and rules, and an accent. Each has a day and a night value at fixed lightness, so any
 * hue clears contrast in both schemes.
 */
export function roomVars(hue: number) {
	return raw({
		"--room-wall": wallColour(hue),
		"--room-wash": `light-dark(oklch(0.965 0.02 ${hue}), oklch(0.235 0.025 ${hue}))`,
		"--room-ink": `light-dark(oklch(0.42 0.085 ${hue}), oklch(0.84 0.07 ${hue}))`,
		"--room-accent": `light-dark(oklch(0.52 0.11 ${hue}), oklch(0.74 0.1 ${hue}))`,
		"--room-line": `light-dark(oklch(0.42 0.085 ${hue} / 0.18), oklch(0.84 0.07 ${hue} / 0.1))`,
	});
}

/** Each room's wallpaper, a pattern drawn in its ink so the room is recognisable before it is read. */
const TEXTURES: Record<RoomSlug, string> = {
	porch:
		"repeating-linear-gradient(to bottom, transparent 0 21px, var(--room-line) 21px 22px), repeating-linear-gradient(90deg, transparent 0 43px, var(--room-line) 43px 44px)",
	study: "repeating-linear-gradient(to bottom, transparent 0 27px, var(--room-line) 27px 28px)",
	gallery:
		"linear-gradient(to bottom, transparent 2.25rem, var(--room-line) 2.25rem 2.45rem, transparent 2.45rem)",
	kitchen:
		"linear-gradient(var(--room-line) 1px, transparent 1px), linear-gradient(90deg, var(--room-line) 1px, transparent 1px)",
	workshop: "radial-gradient(circle, var(--room-line) 1.6px, transparent 2px)",
	garden:
		"radial-gradient(ellipse 30% 40% at 12% 110%, var(--room-line), transparent 70%), radial-gradient(ellipse 25% 35% at 88% 105%, var(--room-line), transparent 70%)",
	attic: "repeating-linear-gradient(90deg, transparent 0 58px, var(--room-line) 58px 60px)",
};

/** The size each room's wallpaper repeats at, where it repeats. */
const TEXTURE_SIZES: Partial<Record<RoomSlug, string>> = {
	kitchen: "24px 24px",
	workshop: "16px 16px",
};

/** The room's wallpaper as a mixin, for a band that should read as being inside the room. */
export function wallpaper(slug: RoomSlug) {
	return raw({
		backgroundColor: "var(--room-wash)",
		backgroundImage: TEXTURES[slug],
		backgroundSize: TEXTURE_SIZES[slug] ?? "auto",
	});
}

/** The page's measure: centred, as wide as the house allows, with a gutter that grows with the window. */
export function measure() {
	return raw({
		inlineSize: "100%",
		maxInlineSize: PAGE_MAX,
		marginInline: "auto",
		paddingInline: "clamp(1rem, 4vw, 2rem)",
		boxSizing: "border-box",
	});
}

/** A small label in tracked capitals, the drawing's annotation style used across the house. */
export function annotation() {
	return raw({
		fontFamily: "var(--fl-sans)",
		fontSize: "0.72rem",
		fontWeight: 600,
		letterSpacing: "0.16em",
		textTransform: "uppercase",
	});
}

namespace RoomPlate {
	export interface Props {
		slug: RoomSlug;
		/** The page title when it is not the room's own name, such as an essay inside the Study. */
		title?: string;
		/** The lede under the title; the room's welcome when omitted. */
		lede?: RemixNode;
		/** A trail back through the house, drawn above the title on pages inside a room. */
		trail?: RemixNode;
		/** Extra content under the lede, such as the room's filters. */
		children?: RemixNode;
	}
}

/**
 * The band that opens every room page: the room's wallpaper, a lit floor plan marking where
 * the visitor stands, the room's floor and name, and its welcome in the owner's voice.
 */
export function RoomPlate(handle: Handle<RoomPlate.Props>) {
	return () => {
		let { children, lede, slug, title, trail } = handle.props;
		let entry = room(slug);
		return (
			<header
				data-slot={`fennel-lane-plate-${slug}`}
				mix={[
					roomVars(entry.hue),
					wallpaper(slug),
					raw({ borderBlockEnd: "1px solid var(--room-line)" }),
				]}
			>
				<div
					mix={[
						measure(),
						raw({
							display: "grid",
							gap: "1.5rem 2.5rem",
							paddingBlock: "clamp(2rem, 5vw, 3.5rem)",
							alignItems: "end",
							"@media (min-width: 48rem)": { gridTemplateColumns: "minmax(0, 1fr) 13rem" },
						}),
					]}
				>
					<div mix={[vstack({ gap: 3 }), raw({ minInlineSize: 0 })]}>
						{trail}
						<p mix={[annotation(), raw({ margin: 0, color: "var(--room-ink)" })]}>{entry.floor}</p>
						<h1
							mix={[
								raw({
									margin: 0,
									fontSize:
										title === undefined
											? "clamp(2.6rem, 7vw, 4.5rem)"
											: "clamp(2rem, 5vw, 3.25rem)",
									lineHeight: 1.05,
									letterSpacing: "-0.015em",
									textWrap: "balance",
									color: "var(--ui-neutral-fg-emphasis)",
								}),
							]}
						>
							{title ?? entry.name}
						</h1>
						<div
							mix={[
								raw({
									margin: 0,
									maxInlineSize: "40rem",
									fontFamily: "var(--fl-serif)",
									fontSize: "clamp(1.05rem, 2vw, 1.25rem)",
									lineHeight: 1.55,
									color: "var(--ui-neutral-fg)",
									textWrap: "pretty",
								}),
							]}
						>
							{lede ?? <p mix={[raw({ margin: 0 })]}>{entry.welcome}</p>}
						</div>
						{children}
					</div>
					<Locator slug={slug} />
				</div>
			</header>
		);
	};
}

/** A small floor plan of the house with the current room lit, so a visitor always knows where they are. */
export function Locator(handle: Handle<{ slug: RoomSlug }>) {
	return () => {
		let { slug } = handle.props;
		return (
			<div
				mix={[
					raw({
						display: "none",
						"@media (min-width: 48rem)": { display: "block" },
					}),
				]}
			>
				<svg
					viewBox="0 120 1000 500"
					aria-hidden="true"
					mix={[raw({ display: "block", inlineSize: "100%", blockSize: "auto" })]}
				>
					{HOUSE_OUTLINE.map((d) => (
						<path
							d={d}
							fill="none"
							stroke="var(--ui-neutral-fg-muted)"
							stroke-width="5"
							stroke-linejoin="round"
						/>
					))}
					{ROOMS.map((entry) => (
						<path
							d={ROOM_SHAPES[entry.slug]}
							fill={entry.slug === slug ? "var(--room-accent)" : "transparent"}
							stroke="var(--ui-neutral-fg-muted)"
							stroke-width="3"
							opacity={entry.slug === slug ? "1" : "0.55"}
						/>
					))}
					<path d="M0 604 H1000" stroke="var(--ui-neutral-fg-muted)" stroke-width="5" />
				</svg>
				<p
					mix={[
						annotation(),
						raw({ margin: "0.5rem 0 0", textAlign: "end", color: "var(--room-ink)" }),
					]}
				>
					You are here
				</p>
			</div>
		);
	};
}

namespace Trail {
	export interface Props {
		href: (page?: string) => string;
		slug: RoomSlug;
	}
}

/** The way back to the room a detail page sits in, written like a door sign. */
export function Trail(handle: Handle<Trail.Props>) {
	return () => {
		let { href, slug } = handle.props;
		return (
			<a
				href={href(slug)}
				mix={[
					annotation(),
					hstack({ gap: 1.5, align: "center" }),
					raw({
						alignSelf: "start",
						color: "var(--room-ink)",
						textDecoration: "none",
						"&:hover": { textDecoration: "underline" },
						"&:focus-visible": { outline: "2px solid var(--ui-brand-ring)", outlineOffset: "3px" },
					}),
				]}
			>
				<span aria-hidden="true">←</span> Back to the {room(slug).name}
			</a>
		);
	};
}
