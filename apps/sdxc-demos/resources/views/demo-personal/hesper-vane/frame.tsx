/**
 * The frame every Hesper Vane page is drawn in: the paper the reader chose, a centred masthead
 * like a small press's title page, the rooms of the house as one row of small capitals, and a
 * colophon for a footer. Also the few typographic parts every room shares.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { focusVisible, hover, when } from "@sdxc/u/state";

import type { ReaderPrefs } from "~/resources/views/demo-personal/hesper-vane/theme";

import { SHOWCASE_URL } from "~/config/constants";
import DemoTheme from "~/resources/components/demo-theme";
import {
	BRAND,
	KIT_LOOK,
	NEUTRAL,
	paperTokens,
	SANS,
	SERIF,
} from "~/resources/views/demo-personal/hesper-vane/theme";
import routes from "~/routes/web";

/** The demo's folder name, which its addresses and its case study are keyed by. */
export const SLUG = "hesper-vane";

/** The rooms of the house, as the masthead lists them; `path` marks the current one. */
export const ROOMS = [
	{ path: "library", label: "Library" },
	{ path: "short-fiction", label: "Short fiction" },
	{ path: "essays", label: "Essays" },
	{ path: "reading", label: "Reading room" },
	{ path: "commonplace", label: "Commonplace" },
	{ path: "workshop", label: "Workshop" },
	{ path: "about", label: "About" },
] as const;

/** Small capitals with a little air between them, the site's voice for labels. */
export function smallCaps() {
	return raw({
		fontVariantCaps: "all-small-caps",
		letterSpacing: "0.09em",
		fontVariantNumeric: "oldstyle-nums",
	});
}

/** A link in running text: ink-coloured, underlined in the rule colour, cinnabar on hover. */
export function inkLink() {
	return [
		raw({
			color: "inherit",
			textDecorationLine: "underline",
			textDecorationColor: "var(--hv-rule)",
			textDecorationThickness: "1px",
			textUnderlineOffset: "0.2em",
		}),
		hover(raw({ textDecorationColor: "var(--hv-accent)", color: "var(--hv-accent)" })),
		focusRing(),
	];
}

/** A link with no underline until hover, for titles and lists that are plainly links. */
export function quietLink() {
	return [
		raw({ color: "inherit", textDecoration: "none" }),
		hover(raw({ color: "var(--hv-accent)" })),
		focusRing(),
	];
}

/** The focus ring every control and link shares: cinnabar, offset from the ink. */
export function focusRing() {
	return focusVisible(
		raw({ outline: "2px solid var(--hv-accent)", outlineOffset: "3px", borderRadius: "2px" }),
	);
}

/** The widest a page's content runs. */
export const PAGE_MAX = "68rem";

/** A page's horizontal frame: centred, capped, with a gutter that never lets text touch glass. */
export function pageColumn(max: string = PAGE_MAX) {
	return raw({
		inlineSize: "100%",
		maxInlineSize: max,
		marginInline: "auto",
		paddingInline: "clamp(1.125rem, 4vw, 2.5rem)",
		boxSizing: "border-box",
	});
}

namespace Frame {
	export interface Props {
		prefs: ReaderPrefs;
		/** The room the page belongs to, a path from {@link ROOMS}; none marks no room. */
		current?: string;
		/** Draws the slim masthead chapters read under, so the page opens on the text. */
		compact?: boolean;
		children: RemixNode;
	}
}

/** Draws the reader's paper, the masthead, the page and the colophon around it. */
export function Frame(handle: Handle<Frame.Props>) {
	return () => {
		let { children, compact = false, current, prefs } = handle.props;
		return (
			<DemoTheme
				brand={BRAND}
				neutral={NEUTRAL}
				tokens={{ "--ui-font-sans": SERIF, "--ui-font-serif": SERIF, "--hv-sans": SANS }}
			>
				<div
					data-slot="hesper-vane"
					data-paper={prefs.paper}
					mix={[
						vstack({ gap: 0, align: "stretch" }),
						raw({
							...paperTokens(prefs.paper),
							...KIT_LOOK,
							flex: "1 0 auto",
							minBlockSize: "100dvh",
							backgroundColor: "var(--hv-paper)",
							color: "var(--hv-ink)",
							fontFamily: SERIF,
							fontSize: "1.0625rem",
							lineHeight: "1.6",
							fontKerning: "normal",
							textRendering: "optimizeLegibility",
						}),
						when(
							"& ::selection",
							raw({ backgroundColor: "color-mix(in oklch, var(--hv-accent) 22%, transparent)" }),
						),
					]}
				>
					<a
						href="#hv-main"
						mix={[
							raw({
								position: "absolute",
								insetInlineStart: "1rem",
								insetBlockStart: "-4rem",
								padding: "0.5rem 0.875rem",
								backgroundColor: "var(--hv-ink)",
								color: "var(--hv-paper)",
								zIndex: "10",
							}),
							when("&:focus", raw({ insetBlockStart: "1rem" })),
						]}
					>
						Skip to the page
					</a>
					{compact ? <SlimMasthead /> : <Masthead current={current} />}
					<main id="hv-main" tabIndex={-1} mix={[raw({ flex: "1 0 auto", outline: "none" })]}>
						{children}
					</main>
					<Colophon />
				</div>
			</DemoTheme>
		);
	};
}

/** Builds an address under the site. */
export function siteHref(page?: string): string {
	return routes.demo.href({ slug: SLUG, page });
}

namespace Masthead {
	export interface Props {
		current?: string;
	}
}

/** The title-page masthead: the author's name set large, a fleuron, the rooms beneath. */
function Masthead(handle: Handle<Masthead.Props>) {
	return () => {
		let { current } = handle.props;
		return (
			<header
				mix={[
					pageColumn(),
					vstack({ gap: 0, align: "center" }),
					raw({ paddingBlockStart: "clamp(2rem, 6vw, 3.5rem)", textAlign: "center" }),
				]}
			>
				<p
					mix={[smallCaps(), raw({ margin: "0", color: "var(--hv-soft)", fontSize: "0.9375rem" })]}
				>
					Fiction, essays &amp; a reading room
				</p>
				<a
					href={siteHref()}
					mix={[
						quietLink(),
						raw({
							fontSize: "clamp(2.375rem, 7vw, 3.75rem)",
							lineHeight: "1.05",
							letterSpacing: "-0.012em",
							marginBlock: "0.25rem 0.5rem",
						}),
					]}
				>
					Hesper Vane
				</a>
				<Fleuron />
				<nav aria-label="Rooms" mix={[raw({ inlineSize: "100%", marginBlockStart: "1rem" })]}>
					<ul
						mix={[
							raw({
								listStyle: "none",
								margin: "0",
								padding: "0.625rem 0",
								display: "flex",
								flexWrap: "wrap",
								justifyContent: "center",
								columnGap: "clamp(0.875rem, 2.4vw, 1.75rem)",
								rowGap: "0.25rem",
								borderBlock: "1px solid var(--hv-rule)",
							}),
						]}
					>
						{ROOMS.map((room) => (
							<li>
								<a
									href={siteHref(room.path)}
									aria-current={current === room.path ? "page" : undefined}
									mix={[
										quietLink(),
										smallCaps(),
										raw({
											display: "inline-block",
											paddingBlock: "0.375rem",
											fontSize: "1.0625rem",
											color: "var(--hv-soft)",
										}),
										when(
											"&[aria-current=page]",
											raw({
												color: "var(--hv-ink)",
												textDecoration: "underline",
												textDecorationColor: "var(--hv-accent)",
												textDecorationThickness: "2px",
												textUnderlineOffset: "0.45em",
											}),
										),
									]}
								>
									{room.label}
								</a>
							</li>
						))}
					</ul>
				</nav>
			</header>
		);
	};
}

/** The masthead a chapter reads under: the name, the way home, search and the settings. */
function SlimMasthead() {
	return () => (
		<header
			mix={[
				pageColumn(),
				hstack({ gap: 4, align: "baseline", justify: "between" }),
				raw({
					paddingBlock: "1.125rem",
					borderBlockEnd: "1px solid var(--hv-rule)",
					flexWrap: "wrap",
				}),
			]}
		>
			<a
				href={siteHref()}
				mix={[quietLink(), raw({ fontSize: "1.375rem", letterSpacing: "-0.01em" })]}
			>
				Hesper Vane
			</a>
			<nav aria-label="Rooms">
				<ul
					mix={[
						raw({ listStyle: "none", margin: "0", padding: "0", display: "flex", gap: "1.25rem" }),
					]}
				>
					<li>
						<a
							href={siteHref("library")}
							mix={[quietLink(), smallCaps(), raw({ color: "var(--hv-soft)" })]}
						>
							Library
						</a>
					</li>
					<li>
						<a
							href={siteHref("search")}
							mix={[quietLink(), smallCaps(), raw({ color: "var(--hv-soft)" })]}
						>
							Search
						</a>
					</li>
				</ul>
			</nav>
		</header>
	);
}

/** A cinnabar fleuron between two short rules, the press mark every title page carries. */
export function Fleuron() {
	return () => (
		<span
			aria-hidden="true"
			mix={[
				hstack({ gap: 3, align: "center", justify: "center" }),
				raw({ color: "var(--hv-accent)", fontSize: "1.25rem", lineHeight: "1" }),
			]}
		>
			<span
				mix={[raw({ inlineSize: "2.5rem", blockSize: "1px", backgroundColor: "var(--hv-rule)" })]}
			/>
			❧
			<span
				mix={[raw({ inlineSize: "2.5rem", blockSize: "1px", backgroundColor: "var(--hv-rule)" })]}
			/>
		</span>
	);
}

/** The colophon: where things are, what the site is set in, and who it belongs to. */
function Colophon() {
	return () => (
		<footer
			mix={[
				pageColumn(),
				raw({
					marginBlockStart: "clamp(4rem, 10vw, 7rem)",
					paddingBlock: "2.5rem 3rem",
					borderBlockStart: "1px solid var(--hv-rule)",
					display: "grid",
					gap: "1.75rem",
					fontSize: "0.9375rem",
					color: "var(--hv-soft)",
				}),
				media("(min-width: 48rem)", raw({ gridTemplateColumns: "1.4fr 1fr 1fr" })),
			]}
		>
			<div mix={[vstack({ gap: 2, align: "start" })]}>
				<span mix={[raw({ fontSize: "1.25rem", color: "var(--hv-ink)" })]}>Hesper Vane</span>
				<p mix={[raw({ margin: "0", maxInlineSize: "34ch", fontStyle: "italic" })]}>
					Set in whichever old-style face your device keeps, Iowan or Palatino by preference, on
					paper of your choosing. Written by hand in a cold room by the Wend.
				</p>
			</div>
			<nav aria-label="Around the house">
				<ul mix={[footerList()]}>
					<li>
						<a href={siteHref("now")} mix={[quietLink()]}>
							Now
						</a>
					</li>
					<li>
						<a href={siteHref("about")} mix={[quietLink()]}>
							About &amp; colophon
						</a>
					</li>
					<li>
						<a href={siteHref("search")} mix={[quietLink()]}>
							Search the house
						</a>
					</li>
					<li>
						<a href={siteHref("settings")} mix={[quietLink()]}>
							Reading settings
						</a>
					</li>
				</ul>
			</nav>
			<p mix={[raw({ margin: "0" })]}>
				© 2026 Hesper Vane, who is invented, as is everything she wrote here.{" "}
				<a href={`${SHOWCASE_URL}/${SLUG}`} mix={[inkLink()]}>
					A demo built with @sdxc/ui
				</a>
				.
			</p>
		</footer>
	);
}

/** An unstyled list stacked with a little air, for the colophon's links. */
function footerList() {
	return raw({ listStyle: "none", margin: "0", padding: "0", display: "grid", gap: "0.375rem" });
}

namespace PageTitle {
	export interface Props {
		/** The small-capitals line above the title that says where the page sits. */
		eyebrow?: RemixNode;
		title: RemixNode;
		/** A sentence under the title, set in italic like a dek. */
		dek?: RemixNode;
		/** Aligns the block to the start for pages that lead with a rail. */
		align?: "center" | "start";
	}
}

/** A page's heading block: an eyebrow, a large serif title and an italic dek. */
export function PageTitle(handle: Handle<PageTitle.Props>) {
	return () => {
		let { align = "center", dek, eyebrow, title } = handle.props;
		return (
			<header
				mix={[
					vstack({ gap: 3, align: align === "center" ? "center" : "start" }),
					raw({
						textAlign: align,
						paddingBlock: "clamp(2.5rem, 7vw, 4.5rem) clamp(1.5rem, 4vw, 2.5rem)",
					}),
				]}
			>
				{eyebrow === undefined ? null : (
					<p mix={[smallCaps(), raw({ margin: "0", color: "var(--hv-accent)" })]}>{eyebrow}</p>
				)}
				<h1
					mix={[
						raw({
							margin: "0",
							fontWeight: "400",
							fontSize: "clamp(2.125rem, 5.5vw, 3.25rem)",
							lineHeight: "1.08",
							letterSpacing: "-0.015em",
							textWrap: "balance",
							maxInlineSize: "20ch",
						}),
					]}
				>
					{title}
				</h1>
				{dek === undefined ? null : (
					<p
						mix={[
							raw({
								margin: "0",
								fontStyle: "italic",
								fontSize: "1.1875rem",
								color: "var(--hv-soft)",
								maxInlineSize: "38rem",
								textWrap: "pretty",
							}),
						]}
					>
						{dek}
					</p>
				)}
			</header>
		);
	};
}

namespace SectionHeading {
	export interface Props {
		id?: string;
		children: RemixNode;
		/** A link at the heading's end, such as "The whole library". */
		more?: { href: string; label: string };
	}
}

/** A room's section heading: small capitals over a hairline, with an optional way on. */
export function SectionHeading(handle: Handle<SectionHeading.Props>) {
	return () => {
		let { children, id, more } = handle.props;
		return (
			<div
				mix={[
					hstack({ gap: 4, align: "baseline", justify: "between" }),
					raw({
						borderBlockEnd: "1px solid var(--hv-rule)",
						paddingBlockEnd: "0.5rem",
						marginBlockEnd: "1.75rem",
						flexWrap: "wrap",
					}),
				]}
			>
				<h2
					id={id}
					mix={[
						smallCaps(),
						raw({ margin: "0", fontSize: "1.125rem", fontWeight: "400", color: "var(--hv-ink)" }),
					]}
				>
					{children}
				</h2>
				{more === undefined ? null : (
					<a
						href={more.href}
						mix={[quietLink(), raw({ fontStyle: "italic", color: "var(--hv-soft)" })]}
					>
						{more.label} →
					</a>
				)}
			</div>
		);
	};
}

namespace Tags {
	export interface Props {
		items: string[];
	}
}

/** Genres or topics as a run of small capitals joined by middots. */
export function Tags(handle: Handle<Tags.Props>) {
	return () => (
		<span mix={[smallCaps(), raw({ color: "var(--hv-soft)" })]}>
			{handle.props.items.join(" · ")}
		</span>
	);
}
