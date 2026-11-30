/**
 * The frame every Curio page hangs in: the cabinet's palette and faces, a header with the
 * nine drawers as labelled tabs and a search of the whole catalogue, and a footer in ink.
 * On a phone the drawers and search fold into one disclosure under the wordmark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { dark, media } from "@sdxc/u/responsive";
import { focusVisible, hover, when } from "@sdxc/u/state";

import type { PaletteScale } from "~/resources/components/demo-theme";
import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import DemoTheme from "~/resources/components/demo-theme";

import { COLLECTIONS } from "./data/collections";
import { column, display, MONO, mono, quietLink, SERIF, tint } from "./parts";

/** Vermilion at hue 32: the catalogue stamp's red, loud on a white wall. */
export const BRAND: PaletteScale = [
	"oklch(0.972 0.018 32)",
	"oklch(0.94 0.042 32)",
	"oklch(0.885 0.085 32)",
	"oklch(0.8 0.135 32)",
	"oklch(0.71 0.18 32)",
	"oklch(0.635 0.205 32)",
	"oklch(0.565 0.2 32)",
	"oklch(0.48 0.175 32)",
	"oklch(0.4 0.145 32)",
	"oklch(0.32 0.11 32)",
	"oklch(0.23 0.075 32)",
];

/** Cool gallery greys at hue 255, so warm paper labels and cream tape stand off the wall. */
export const NEUTRAL: PaletteScale = [
	"oklch(0.978 0.004 255)",
	"oklch(0.952 0.006 255)",
	"oklch(0.905 0.009 255)",
	"oklch(0.82 0.012 255)",
	"oklch(0.7 0.014 255)",
	"oklch(0.58 0.015 255)",
	"oklch(0.48 0.015 255)",
	"oklch(0.39 0.014 255)",
	"oklch(0.29 0.012 255)",
	"oklch(0.21 0.01 255)",
	"oklch(0.155 0.008 255)",
];

/** The faces and corner radii the DemoTheme tokens carry into `@sdxc/ui` parts. */
export const TOKENS: Record<`--${string}`, string> = {
	"--ui-radius-md": "2px",
	"--ui-radius-lg": "3px",
	"--curio-display":
		"'Helvetica Neue', 'Arial Nova', 'Nimbus Sans', Helvetica, Arial, system-ui, sans-serif",
	"--curio-mono": "ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace",
	"--curio-serif":
		"'Iowan Old Style', 'Palatino Linotype', Palatino, 'Book Antiqua', Georgia, serif",
};

/** The cabinet's own colours in the light scheme: wall, paper, ink, tape and one per drawer. */
const LIGHT = {
	"--curio-wall": "oklch(0.965 0.005 255)",
	"--curio-wall-deep": "oklch(0.92 0.008 255)",
	"--curio-paper": "oklch(0.985 0.012 85)",
	"--curio-ink": "oklch(0.18 0.012 255)",
	"--curio-muted": "oklch(0.45 0.014 255)",
	"--curio-rule": "oklch(0.18 0.012 255 / 0.16)",
	"--curio-tape": "oklch(0.9 0.07 95 / 0.62)",
	"--curio-on-key": "oklch(0.15 0.01 255)",
	"--curio-annotate": "oklch(0.5 0.18 32)",
	"--curio-photographs": "oklch(0.62 0.16 255)",
	"--curio-records": "oklch(0.64 0.2 32)",
	"--curio-games": "oklch(0.7 0.13 165)",
	"--curio-journeys": "oklch(0.8 0.15 82)",
	"--curio-films": "oklch(0.66 0.2 355)",
	"--curio-keys": "oklch(0.74 0.12 92)",
	"--curio-writing": "oklch(0.62 0.12 280)",
	"--curio-workbench": "oklch(0.8 0.17 128)",
	"--curio-learning": "oklch(0.66 0.16 310)",
};

/** The same roles in the dark scheme: a night wall, dim paper and the drawer colours lifted. */
const DARK = {
	"--curio-wall": "oklch(0.19 0.012 255)",
	"--curio-wall-deep": "oklch(0.24 0.014 255)",
	"--curio-paper": "oklch(0.26 0.01 70)",
	"--curio-ink": "oklch(0.95 0.01 85)",
	"--curio-muted": "oklch(0.75 0.012 255)",
	"--curio-rule": "oklch(0.95 0.01 85 / 0.18)",
	"--curio-tape": "oklch(0.75 0.07 95 / 0.4)",
	"--curio-on-key": "oklch(0.15 0.01 255)",
	"--curio-annotate": "oklch(0.8 0.13 32)",
	"--curio-photographs": "oklch(0.72 0.13 255)",
	"--curio-records": "oklch(0.72 0.17 32)",
	"--curio-games": "oklch(0.76 0.12 165)",
	"--curio-journeys": "oklch(0.82 0.13 82)",
	"--curio-films": "oklch(0.74 0.16 355)",
	"--curio-keys": "oklch(0.8 0.11 92)",
	"--curio-writing": "oklch(0.74 0.1 280)",
	"--curio-workbench": "oklch(0.84 0.15 128)",
	"--curio-learning": "oklch(0.75 0.13 310)",
};

/** Personal pages the header names beside the drawers, by path. */
const PERSONAL_LINKS = [
	{ label: "About", path: "about" },
	{ label: "Now", path: "now" },
	{ label: "Register", path: "register" },
] as const;

namespace CurioShell {
	export interface Props {
		context: DemoPersonalContext;
		/** The drawer or personal page the visitor is in, marked current in the header. */
		current?: string;
		children: RemixNode;
	}
}

/** Renders the themed page: skip link, header, the page as `<main>` and the footer. */
export function CurioShell(handle: Handle<CurioShell.Props>) {
	return () => {
		let { children, context, current } = handle.props;
		return (
			<DemoTheme brand={BRAND} neutral={NEUTRAL} tokens={TOKENS}>
				<div
					mix={[
						raw({
							...LIGHT,
							minBlockSize: "100dvh",
							display: "flex",
							flexDirection: "column",
							backgroundColor: "var(--curio-wall)",
							color: "var(--curio-ink)",
							"--ui-bg": "var(--curio-wall)",
						}),
						dark(raw(DARK)),
						when(
							"& ::selection",
							raw({ backgroundColor: "var(--curio-journeys)", color: "var(--curio-on-key)" }),
						),
					]}
				>
					<a
						href="#curio-main"
						mix={[
							mono(),
							raw({
								position: "absolute",
								insetInlineStart: "1rem",
								insetBlockStart: "-4rem",
								zIndex: 10,
								padding: "0.6rem 0.9rem",
								backgroundColor: "var(--curio-ink)",
								color: "var(--curio-wall)",
							}),
							focusVisible(raw({ insetBlockStart: "1rem" })),
						]}
					>
						Skip to the cabinet
					</a>
					<Header context={context} current={current} />
					<main
						id="curio-main"
						mix={[raw({ flex: "1 0 auto", paddingBlockEnd: "clamp(3rem, 8vw, 6rem)" })]}
					>
						{children}
					</main>
					<Footer context={context} />
				</div>
			</DemoTheme>
		);
	};
}

namespace Header {
	export interface Props {
		context: DemoPersonalContext;
		current?: string;
	}
}

/** The wordmark, the personal pages and search on one line, and the drawer tabs under it. */
function Header(handle: Handle<Header.Props>) {
	return () => {
		let { context, current } = handle.props;
		let { href } = context;
		return (
			<header
				mix={[
					raw({
						borderBlockEnd: "2px solid var(--curio-ink)",
						backgroundColor: "var(--curio-wall)",
					}),
				]}
			>
				<div
					mix={[
						column(),
						hstack({ gap: 6, align: "center", justify: "between" }),
						raw({ paddingBlock: "1rem", flexWrap: "wrap" }),
					]}
				>
					<a
						href={href()}
						mix={[
							raw({ color: "inherit", textDecoration: "none", display: "grid", gap: "0.2rem" }),
							focusVisible(raw({ outline: "2px solid var(--curio-ink)", outlineOffset: "4px" })),
						]}
					>
						<span mix={[display("2.1rem"), raw({ letterSpacing: "-0.06em" })]}>
							Curio<span mix={[raw({ color: "var(--curio-records)" })]}>.</span>
						</span>
						<span mix={[mono("0.62rem"), raw({ color: "var(--curio-muted)" })]}>
							Cabinet of Noor Achterberg · est. 2014
						</span>
					</a>
					<div
						mix={[
							hstack({ gap: 6, align: "center" }),
							raw({ display: "none" }),
							media("(min-width: 64rem)", raw({ display: "flex" })),
						]}
					>
						<nav aria-label="About Noor">
							<ul mix={[hstack({ gap: 5 }), raw({ listStyle: "none", margin: 0, padding: 0 })]}>
								{PERSONAL_LINKS.map((link) => (
									<li>
										<a
											href={href(link.path)}
											aria-current={current === link.path ? "page" : undefined}
											mix={[
												mono("0.74rem"),
												quietLink(),
												when(
													"&[aria-current]",
													raw({
														textDecoration: "underline",
														textDecorationThickness: "2px",
														textUnderlineOffset: "0.3em",
													}),
												),
											]}
										>
											{link.label}
										</a>
									</li>
								))}
							</ul>
						</nav>
						<SearchForm context={context} />
					</div>
					<MobileDrawers context={context} current={current} />
				</div>
				<nav
					aria-label="Drawers"
					mix={[raw({ display: "none" }), media("(min-width: 64rem)", raw({ display: "block" }))]}
				>
					<ul
						mix={[
							column(),
							raw({
								listStyle: "none",
								marginBlock: 0,
								display: "grid",
								gridTemplateColumns: "repeat(9, minmax(0, 1fr))",
							}),
						]}
					>
						{COLLECTIONS.map((entry) => (
							<li
								mix={[
									raw({ borderInlineStart: "1px solid var(--curio-rule)" }),
									when("&:last-child", raw({ borderInlineEnd: "1px solid var(--curio-rule)" })),
								]}
							>
								<DrawerTab
									href={href(entry.id)}
									current={current === entry.id}
									letter={entry.drawer}
									label={entry.label}
									color={tint(entry.id)}
								/>
							</li>
						))}
					</ul>
				</nav>
			</header>
		);
	};
}

namespace DrawerTab {
	export interface Props {
		href: string;
		current: boolean;
		letter: string;
		label: string;
		color: string;
	}
}

/**
 * One drawer as a tab: its letter and name over a bar of its colour, which rises to fill the
 * tab under the pointer and stays filled on the drawer the visitor is in.
 */
function DrawerTab(handle: Handle<DrawerTab.Props>) {
	return () => {
		let { color, current, href, label, letter } = handle.props;
		return (
			<a
				href={href}
				aria-current={current ? "page" : undefined}
				style={`--curio-tab: ${color}`}
				mix={[
					vstack({ gap: 0.5, align: "start" }),
					raw({
						position: "relative",
						paddingBlock: "0.7rem 0.95rem",
						paddingInline: "0.7rem",
						color: "inherit",
						textDecoration: "none",
						isolation: "isolate",
						backgroundImage: "linear-gradient(var(--curio-tab), var(--curio-tab))",
						backgroundRepeat: "no-repeat",
						backgroundPosition: "bottom",
						backgroundSize: "100% 5px",
						transition: "background-size 200ms ease",
					}),
					hover(raw({ backgroundSize: "100% 100%", color: "var(--curio-on-key)" })),
					when(
						"&[aria-current]",
						raw({ backgroundSize: "100% 100%", color: "var(--curio-on-key)" }),
					),
					focusVisible(raw({ outline: "2px solid var(--curio-ink)", outlineOffset: "-4px" })),
				]}
			>
				<span mix={[mono("0.62rem"), raw({ opacity: 0.75 })]}>Drawer {letter}</span>
				<span
					mix={[
						raw({
							fontFamily: "var(--curio-display)",
							fontWeight: 750,
							fontSize: "0.98rem",
							letterSpacing: "-0.01em",
							whiteSpace: "nowrap",
						}),
					]}
				>
					{label}
				</span>
			</a>
		);
	};
}

namespace SearchForm {
	export interface Props {
		context: DemoPersonalContext;
		/** Lets the field fill its row, as it does in the phone menu. */
		wide?: boolean;
	}
}

/** A GET search of the whole catalogue, answered by the search page. */
function SearchForm(handle: Handle<SearchForm.Props>) {
	return () => {
		let { context, wide } = handle.props;
		let id = wide ? "curio-search-phone" : "curio-search";
		return (
			<form
				method="get"
				action={context.href("search")}
				role="search"
				mix={[hstack({ gap: 0, align: "stretch" }), raw({ inlineSize: wide ? "100%" : "auto" })]}
			>
				<input
					id={id}
					aria-label="Search the cabinet"
					type="search"
					name="q"
					placeholder="Search every drawer"
					value={context.path === "search" ? (context.query.get("q") ?? "") : ""}
					mix={[
						raw({
							flex: "1 1 auto",
							inlineSize: wide ? "100%" : "13rem",
							minInlineSize: 0,
							fontFamily: MONO,
							fontSize: "0.8rem",
							padding: "0.55rem 0.7rem",
							border: "1.5px solid var(--curio-ink)",
							borderInlineEnd: 0,
							borderRadius: 0,
							backgroundColor: "var(--curio-paper)",
							color: "var(--curio-ink)",
						}),
						focusVisible(raw({ outline: "2px solid var(--curio-records)", outlineOffset: "1px" })),
					]}
				/>
				<button
					type="submit"
					mix={[
						mono("0.72rem"),
						raw({
							padding: "0.55rem 0.8rem",
							border: "1.5px solid var(--curio-ink)",
							backgroundColor: "var(--curio-ink)",
							color: "var(--curio-wall)",
							cursor: "pointer",
							fontWeight: 700,
						}),
						hover(raw({ backgroundColor: "var(--curio-records)", color: "var(--curio-on-key)" })),
						focusVisible(raw({ outline: "2px solid var(--curio-records)", outlineOffset: "2px" })),
					]}
				>
					Find
				</button>
			</form>
		);
	};
}

/**
 * The phone's menu: a disclosure under the wordmark opening onto search, the nine drawers as a
 * grid of coloured labels, and the personal pages. Hidden once the header has room for tabs.
 */
function MobileDrawers(handle: Handle<Header.Props>) {
	return () => {
		let { context, current } = handle.props;
		let { href } = context;
		return (
			<details
				mix={[raw({ inlineSize: "100%" }), media("(min-width: 64rem)", raw({ display: "none" }))]}
			>
				<summary
					mix={[
						mono("0.76rem"),
						raw({
							cursor: "pointer",
							listStyle: "none",
							display: "flex",
							justifyContent: "space-between",
							alignItems: "center",
							padding: "0.6rem 0.75rem",
							border: "1.5px solid var(--curio-ink)",
							fontWeight: 700,
						}),
						when("&::-webkit-details-marker", raw({ display: "none" })),
						when(
							":is(details[open]) > &",
							raw({ backgroundColor: "var(--curio-ink)", color: "var(--curio-wall)" }),
						),
						focusVisible(raw({ outline: "2px solid var(--curio-records)", outlineOffset: "2px" })),
					]}
				>
					<span>Open the drawers</span>
					<span aria-hidden="true">A–I ↓</span>
				</summary>
				<div mix={[vstack({ gap: 4, align: "stretch" }), raw({ paddingBlock: "1rem 0.5rem" })]}>
					<SearchForm context={context} wide />
					<nav aria-label="Drawers on this phone">
						<ul
							mix={[
								raw({
									listStyle: "none",
									margin: 0,
									padding: 0,
									display: "grid",
									gridTemplateColumns: "repeat(auto-fill, minmax(8.5rem, 1fr))",
									gap: "0.4rem",
								}),
							]}
						>
							{COLLECTIONS.map((entry) => (
								<li>
									<a
										href={href(entry.id)}
										aria-current={current === entry.id ? "page" : undefined}
										mix={[
											hstack({ gap: 2, align: "center" }),
											raw({
												padding: "0.55rem 0.6rem",
												border: "1px solid var(--curio-rule)",
												backgroundColor: "var(--curio-paper)",
												color: "inherit",
												textDecoration: "none",
												fontWeight: 650,
												fontSize: "0.92rem",
											}),
											when(
												"&[aria-current]",
												raw({
													backgroundColor: tint(entry.id),
													color: "var(--curio-on-key)",
													borderColor: "var(--curio-ink)",
												}),
											),
										]}
									>
										<span
											aria-hidden="true"
											mix={[
												mono("0.66rem"),
												raw({
													display: "grid",
													placeItems: "center",
													inlineSize: "1.4rem",
													blockSize: "1.4rem",
													backgroundColor: tint(entry.id),
													color: "var(--curio-on-key)",
													flex: "none",
												}),
											]}
										>
											{entry.drawer}
										</span>
										{entry.label}
									</a>
								</li>
							))}
						</ul>
					</nav>
					<nav aria-label="About Noor on this phone">
						<ul mix={[hstack({ gap: 5 }), raw({ listStyle: "none", margin: 0, padding: 0 })]}>
							{PERSONAL_LINKS.map((link) => (
								<li>
									<a
										href={href(link.path)}
										aria-current={current === link.path ? "page" : undefined}
										mix={[mono("0.76rem"), quietLink()]}
									>
										{link.label}
									</a>
								</li>
							))}
						</ul>
					</nav>
				</div>
			</details>
		);
	};
}

namespace Footer {
	export interface Props {
		context: DemoPersonalContext;
	}
}

/** The footer in ink: the wordmark huge and cropped, every drawer, the personal pages, a colophon. */
function Footer(handle: Handle<Footer.Props>) {
	return () => {
		let { href } = handle.props.context;
		return (
			<footer
				mix={[
					raw({
						backgroundColor: "var(--curio-ink)",
						color: "var(--curio-wall)",
						overflow: "hidden",
					}),
				]}
			>
				<div
					mix={[
						column(),
						raw({
							display: "grid",
							gap: "2rem",
							paddingBlock: "3rem 0",
							gridTemplateColumns: "repeat(auto-fit, minmax(14rem, 1fr))",
						}),
					]}
				>
					<div mix={[vstack({ gap: 3, align: "start" })]}>
						<p
							mix={[
								raw({
									fontFamily: SERIF,
									fontStyle: "italic",
									fontSize: "1.15rem",
									lineHeight: 1.45,
									margin: 0,
									maxInlineSize: "22rem",
								}),
							]}
						>
							Every label in this cabinet is a guess, written down and marked as one. Come round and
							hold any of it.
						</p>
						<span mix={[mono("0.66rem"), raw({ opacity: 0.7 })]}>
							Catalogued by hand with Keyring, SW·002
						</span>
					</div>
					<nav aria-label="Every drawer">
						<ul
							mix={[
								raw({ listStyle: "none", margin: 0, padding: 0, columns: 2, columnGap: "1.5rem" }),
							]}
						>
							{COLLECTIONS.map((entry) => (
								<li mix={[raw({ paddingBlock: "0.2rem", breakInside: "avoid" })]}>
									<a href={href(entry.id)} mix={[quietLink(), raw({ fontSize: "0.95rem" })]}>
										<span
											aria-hidden="true"
											mix={[
												mono("0.66rem"),
												raw({ color: tint(entry.id), marginInlineEnd: "0.5rem" }),
											]}
										>
											{entry.drawer}
										</span>
										{entry.label}
									</a>
								</li>
							))}
						</ul>
					</nav>
					<nav aria-label="Noor and the catalogue">
						<ul
							mix={[
								raw({ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.35rem" }),
							]}
						>
							{[...PERSONAL_LINKS, { label: "Search", path: "search" }].map((link) => (
								<li>
									<a href={href(link.path)} mix={[mono("0.76rem"), quietLink()]}>
										{link.label}
									</a>
								</li>
							))}
						</ul>
					</nav>
				</div>
				<p
					aria-hidden="true"
					mix={[
						display("clamp(5rem, 21vw, 18rem)"),
						column(),
						raw({
							letterSpacing: "-0.07em",
							lineHeight: 0.72,
							marginBlockStart: "2rem",
							marginBlockEnd: "-0.12em",
							color: "transparent",
							WebkitTextStroke: "1.5px var(--curio-wall)",
							whiteSpace: "nowrap",
						}),
					]}
				>
					Curio<span mix={[raw({ color: "var(--curio-records)", WebkitTextStroke: "0" })]}>.</span>
				</p>
			</footer>
		);
	};
}
