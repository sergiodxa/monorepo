/**
 * The heads-up display that floats over the full-window map: chunky coloured rail tiles with
 * their card flyouts, windows the player opens, and the status bar's readouts. The game
 * assembles the pieces; each one lays out only what it is given, whatever the map's projection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { Keyboard, Popover } from "@sdxc/ui";
import { css, on, ref } from "remix/component";

import type { ArtName } from "./art";

import { Art, CATEGORY_COLORS } from "./art";
import { RoadSection } from "./road-section";

/**
 * The one space between a panel's edge and its content, between panels, and between a panel and
 * the window's edge, so every piece of the HUD sits on the same 12px rhythm.
 */
export const HUD_INSET = "var(--hud-inset)";

/** The rail's width with the space on both its sides, which pieces beside it keep clear of. */
export const RAIL_WIDTH = "var(--hud-rail)";

/** The width of a column of windows beside the map, narrowed so the rail always fits beside it. */
export const COLUMN_WIDTH = `min(22rem, calc(100% - ${RAIL_WIDTH} - 2 * ${HUD_INSET}))`;

/** The status bar's height with the space on both its sides, which floating pieces keep clear of. */
export const STATUS_HEIGHT = "var(--hud-status)";

/** The rounded face titles, money and counts are set in, so the HUD reads as part of a game. */
export const DISPLAY_FONT =
	'ui-rounded, "SF Pro Rounded", "Nunito", "Varela Round", "Arial Rounded MT Bold", system-ui, sans-serif';

/**
 * The HUD's palette as custom properties on the game's root, warm parchment by day and deep
 * night-blue glass in dark mode, so every floating piece shares one material.
 */
export function hudTheme() {
	return css({
		"--hud-panel": "linear-gradient(180deg, #fffdf7 0%, #f6efe0 100%)",
		"--hud-panel-flat": "#fbf6ea",
		"--hud-edge": "#e2d6bd",
		"--hud-ink": "#2b2a33",
		"--hud-muted": "#7a7265",
		"--hud-well": "rgba(120, 100, 60, 0.1)",
		"--hud-shadow": "0 10px 30px rgba(60, 40, 10, 0.22), 0 2px 0 rgba(255, 255, 255, 0.8) inset",
		"--hud-accent": "#ff8a3d",
		"--hud-inset": "0.75rem",
		"--hud-item-gap": "0.5rem",
		"--hud-group-gap": "1rem",
		"--hud-pace": "1.875rem",
		"--hud-pace-pad": "0.375rem",
		"--hud-chip-pad": "0.5rem",
		"--hud-value-size": "0.9375rem",
		"--hud-badge-icon": "grid",
		"--hud-key": "3rem",
		"--hud-col": "4.5rem",
		"--hud-caption": "block",
		"--hud-rail-columns": "1",
		"--hud-rail":
			"calc(var(--hud-rail-columns) * var(--hud-col) + (var(--hud-rail-columns) - 1) * 0.5rem + 4 * var(--hud-inset) + 2px)",
		"--hud-status": "calc(2.25rem + 4 * var(--hud-inset) + 2px)",
		"@media (max-height: 1040px)": { "--hud-rail-columns": "2" },
		"@media (max-height: 640px)": {
			"--hud-item-gap": "0.375rem",
			"--hud-group-gap": "0.5rem",
			"--hud-pace": "1.5rem",
			"--hud-pace-pad": "0.125rem",
			"--hud-chip-pad": "0.375rem",
			"--hud-value-size": "0.875rem",
			"--hud-badge-icon": "none",
			"--hud-rail-columns": "3",
			"--hud-key": "2.5rem",
			"--hud-col": "2.5rem",
			"--hud-caption": "none",
		},
		"@media (max-width: 560px)": {
			"--hud-pace-pad": "0.25rem",
			"--hud-pace": "1.5rem",
			"--hud-chip-pad": "0.375rem",
			"--hud-value-size": "0.875rem",
			"--hud-group-gap": "0.5rem",
			"--hud-rail-columns": "2",
			"--hud-key": "2.5rem",
			"--hud-col": "2.5rem",
			"--hud-caption": "none",
		},
		"@media (prefers-color-scheme: dark)": {
			"--hud-panel":
				"linear-gradient(180deg, rgba(38, 44, 66, 0.94) 0%, rgba(24, 28, 44, 0.96) 100%)",
			"--hud-panel-flat": "#1f2438",
			"--hud-edge": "rgba(255, 255, 255, 0.12)",
			"--hud-ink": "#f4f1ea",
			"--hud-muted": "#a6abc2",
			"--hud-well": "rgba(255, 255, 255, 0.06)",
			"--hud-shadow": "0 12px 32px rgba(0, 0, 0, 0.5), 0 1px 0 rgba(255, 255, 255, 0.08) inset",
		},
	});
}

/** The material every floating HUD piece is made of, readable over any part of the map. */
export function hudSurface() {
	return css({
		background: "var(--hud-panel)",
		color: "var(--hud-ink)",
		border: "1px solid var(--hud-edge)",
		boxShadow: "var(--hud-shadow)",
		backdropFilter: "blur(12px)",
		"@media (prefers-reduced-transparency: reduce)": {
			background: "var(--hud-panel-flat)",
			backdropFilter: "none",
		},
	});
}

/** A category's paint: the tile gradient and the darker lip its depth is drawn with. */
function paint(category: string) {
	let color = CATEGORY_COLORS[category] ?? CATEGORY_COLORS.game ?? { base: "#666", deep: "#333" };
	return {
		"--tile": color.base,
		"--tile-deep": color.deep,
	};
}

/**
 * A chunky game key: a coloured tile with a lip below it. It brightens under the cursor and dims
 * when pressed, holding its place so it never slips out from under the pointer.
 */
function gameKey(size: string) {
	return css({
		position: "relative",
		display: "grid",
		placeItems: "center",
		inlineSize: size,
		blockSize: size,
		padding: "0",
		border: "0",
		borderRadius: "14px",
		color: "#fff",
		background:
			"linear-gradient(180deg, color-mix(in oklch, var(--tile) 82%, white) 0%, var(--tile) 55%, color-mix(in oklch, var(--tile) 88%, black) 100%)",
		boxShadow:
			"0 4px 0 var(--tile-deep), 0 7px 12px rgba(0, 0, 0, 0.28), inset 0 1.5px 0 rgba(255, 255, 255, 0.45)",
		cursor: "pointer",
		transition: "box-shadow 120ms, filter 120ms",
		"&:hover": { filter: "brightness(1.1) saturate(1.05)" },
		"&:active": {
			filter: "brightness(0.92)",
			boxShadow:
				"0 1px 0 var(--tile-deep), 0 2px 4px rgba(0, 0, 0, 0.25), inset 0 1.5px 0 rgba(255, 255, 255, 0.3)",
		},
		'&[aria-pressed="true"], &[data-active], &:has(+ :popover-open)': {
			outline: "3px solid #fff",
			outlineOffset: "2px",
			boxShadow:
				"0 4px 0 var(--tile-deep), 0 0 0 7px color-mix(in oklch, var(--tile) 45%, transparent), 0 8px 16px rgba(0, 0, 0, 0.3)",
		},
		"&:focus-visible": { outline: "3px solid var(--hud-accent)", outlineOffset: "3px" },
		"@media (prefers-reduced-motion: reduce)": {
			transition: "none",
			"&:hover, &:active": { filter: "none" },
		},
	});
}

/** The column of category tiles floating at the window's right edge, in its two groups. */
export function Rail(handle: Handle<{ label: string; children: RemixNode }>) {
	return () => (
		<nav
			aria-label={handle.props.label}
			mix={[
				hudSurface(),
				css({
					position: "absolute",
					anchorName: "--hud-rail",
					insetInlineEnd: HUD_INSET,
					insetBlockStart: HUD_INSET,
					maxBlockSize: `calc(100% - ${STATUS_HEIGHT} - ${HUD_INSET})`,
					display: "flex",
					flexDirection: "column",
					gap: "1rem",
					padding: HUD_INSET,
					borderRadius: "20px",
					overflowY: "auto",
					overflowX: "hidden",
					scrollbarWidth: "none",
					zIndex: "3",
				}),
			]}
		>
			{handle.props.children}
		</nav>
	);
}

/**
 * One group of rail tiles under a small heading, laid in as many columns as the screen's height
 * allows; short screens drop the heading with the captions and keep its name for screen readers.
 */
export function RailGroup(handle: Handle<{ id: string; label: string; children: RemixNode }>) {
	return () => (
		<div
			role="group"
			aria-labelledby={handle.props.id}
			mix={css({
				display: "grid",
				gridTemplateColumns: "repeat(var(--hud-rail-columns), var(--hud-col))",
				gap: "0.5rem",
				flexShrink: "0",
			})}
		>
			<span
				id={handle.props.id}
				mix={css({
					gridColumn: "1 / -1",
					display: "var(--hud-caption)",
					fontSize: "0.625rem",
					fontWeight: "800",
					letterSpacing: "0.06em",
					textTransform: "uppercase",
					color: "var(--hud-muted)",
				})}
			>
				{handle.props.label}
			</span>
			{handle.props.children}
		</div>
	);
}

/** A tile's caption under it, sized by the rail's column so the longest label still fits. */
function TileCaption(handle: Handle<{ caption: string }>) {
	return () => (
		<span
			aria-hidden="true"
			data-caption=""
			mix={css({
				display: "var(--hud-caption)",
				maxInlineSize: "100%",
				fontFamily: DISPLAY_FONT,
				fontSize: "0.6875rem",
				fontWeight: "800",
				lineHeight: "1.3",
				textAlign: "center",
				color: "var(--hud-ink)",
				whiteSpace: "nowrap",
			})}
		>
			{handle.props.caption}
		</span>
	);
}

/** The room a tile and its caption take in the rail: one column wide. */
function tileSlot() {
	return css({
		display: "grid",
		justifyItems: "center",
		alignContent: "start",
		gap: "0.375rem",
		inlineSize: "var(--hud-col)",
	});
}

/**
 * A rail tile that acts at once: picking the inspector, or opening a window. `pressed` marks it
 * while its mode or window is on. Its data attribute says what it does, so the tile needs no handler.
 */
export function RailAction(
	handle: Handle<{
		art: ArtName;
		label: string;
		caption: string;
		tool?: string;
		window?: string;
		pressed: boolean;
		shortcut?: string;
		/** A count drawn on the tile's corner, such as advisors waiting to talk, with its sentence. */
		badge?: { count: number; label: string };
	}>,
) {
	return () => {
		let { art, badge, caption, label, pressed, shortcut, tool, window } = handle.props;
		let named = badge === undefined || badge.count === 0 ? label : `${label}: ${badge.label}`;
		return (
			<div mix={[tileSlot(), css({ position: "relative" })]}>
				<button
					type="button"
					aria-label={named}
					aria-pressed={pressed}
					title={shortcut === undefined ? label : `${label} (${shortcut})`}
					data-tool={tool}
					data-window={window}
					style={paint(art)}
					mix={gameKey("var(--hud-key)")}
				>
					<Art name={art} size={30} />
				</button>
				{badge === undefined || badge.count === 0 ? null : (
					<span
						data-badge
						aria-hidden="true"
						mix={css({
							position: "absolute",
							insetBlockStart: "-4px",
							insetInlineEnd: "calc(50% - var(--hud-key) / 2 - 6px)",
							minInlineSize: "1.25rem",
							blockSize: "1.25rem",
							padding: "0 0.25rem",
							display: "grid",
							placeItems: "center",
							borderRadius: "999px",
							fontFamily: DISPLAY_FONT,
							fontSize: "0.75rem",
							fontWeight: "900",
							color: "#fff",
							background: "#e03131",
							boxShadow: "0 0 0 2px var(--hud-panel-flat)",
							pointerEvents: "none",
						})}
					>
						{badge.count}
					</span>
				)}
				<TileCaption caption={caption} />
			</div>
		);
	};
}

/**
 * A rail tile that opens a flyout of cards beside the rail; `active` marks it while one of its
 * tools is in hand. The flyout pops in beside the tile and dismisses on Escape or a click away.
 */
export function RailFlyout(
	handle: Handle<{
		id: string;
		art: ArtName;
		label: string;
		caption: string;
		active?: boolean;
		children: RemixNode;
	}>,
) {
	return () => {
		let { active = false, art, caption, children, id, label } = handle.props;
		return (
			<div mix={tileSlot()}>
				<button
					type="button"
					aria-label={label}
					title={label}
					commandfor={id}
					command="toggle-popover"
					data-active={active || undefined}
					style={paint(art)}
					mix={gameKey("var(--hud-key)")}
				>
					<Art name={art} size={30} />
				</button>
				<Popover
					id={id}
					placement="left-start"
					aria-label={label}
					style={paint(art)}
					mix={css({
						"&:not(#\\#)": {
							positionArea: "none",
							positionAnchor: "auto",
							inset: "auto",
							insetBlockStart: `max(${HUD_INSET}, anchor(top))`,
							insetBlockEnd: STATUS_HEIGHT,
							right: `calc(anchor(--hud-rail left) + ${HUD_INSET})`,
							margin: "0",
							padding: "0",
							border: "none",
							background: "transparent",
							boxShadow: "none",
							overflow: "visible",
						},
						pointerEvents: "none",
						inlineSize: `min(23rem, calc(100vw - ${RAIL_WIDTH} - 3 * ${HUD_INSET}))`,
						blockSize: "auto",
						transformOrigin: "right top",
						transition:
							"transform 160ms ease-out, opacity 120ms, display 160ms allow-discrete, overlay 160ms allow-discrete",
						"@starting-style": { transform: "scale(0.92) translateX(8px)", opacity: "0" },
						"@media (prefers-reduced-motion: reduce)": { transition: "none" },
					})}
				>
					<div
						data-flyout-panel
						mix={[
							hudSurface(),
							css({
								display: "grid",
								gridTemplateRows: "auto minmax(0, 1fr)",
								maxBlockSize: "min(36rem, 100%)",
								borderRadius: "18px",
								overflow: "hidden",
								pointerEvents: "auto",
							}),
						]}
					>
						<header
							mix={css({
								display: "flex",
								alignItems: "center",
								gap: "0.625rem",
								padding: HUD_INSET,
								color: "#fff",
								background: "linear-gradient(180deg, var(--tile), var(--tile-deep))",
								boxShadow: "inset 0 -2px 0 rgba(0,0,0,0.15)",
							})}
						>
							<Art name={art} size={28} />
							<h2
								mix={css({
									margin: "0",
									fontFamily: DISPLAY_FONT,
									fontSize: "1.0625rem",
									fontWeight: "800",
									textShadow: "0 1px 0 rgba(0,0,0,0.25)",
								})}
							>
								{label}
							</h2>
						</header>
						<div
							mix={css({ overflowY: "auto", padding: HUD_INSET, display: "grid", gap: HUD_INSET })}
						>
							{children}
						</div>
					</div>
				</Popover>
				<TileCaption caption={caption} />
			</div>
		);
	};
}

/** A grid of tool cards inside a flyout, as many across as fit. */
export function CardGrid(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<div
			mix={css({
				display: "grid",
				gridTemplateColumns: "repeat(auto-fill, minmax(6.5rem, 1fr))",
				gap: "0.5rem",
			})}
		>
			{handle.props.children}
		</div>
	);
}

/**
 * One tool as a card: its picture, name, price and key. The game reads `data-tool` (and
 * `data-design` for a road) from the click, so a card carries what it picks and no handler.
 */
export function ToolCard(
	handle: Handle<{
		tool: string;
		art: ArtName;
		name: string;
		price?: string;
		/** A short line under the name comparing it with its neighbours, such as its capacity. */
		detail?: string;
		/** What it costs to run a month, marked when the city cannot cover it. */
		running?: { text: string; over: boolean };
		shortcut?: string;
		design?: string;
		/** A road's lanes each way, drawn in place of the art so its width reads beside the price. */
		lanes?: { each: number; divided: boolean };
		active: boolean;
	}>,
) {
	return () => {
		let { active, art, design, detail, lanes, name, price, running, shortcut, tool } = handle.props;
		return (
			<button
				type="button"
				data-tool={tool}
				data-design={design}
				aria-pressed={active}
				mix={css({
					position: "relative",
					display: "grid",
					justifyItems: "center",
					alignContent: "start",
					gap: "0.25rem",
					padding: HUD_INSET,
					border: "2px solid var(--hud-edge)",
					borderRadius: "14px",
					background: "var(--hud-well)",
					color: "var(--hud-ink)",
					font: "inherit",
					cursor: "pointer",
					boxShadow: "0 3px 0 var(--hud-edge)",
					transition: "box-shadow 110ms, border-color 110ms, background 110ms",
					"&:hover": { borderColor: "var(--tile)", background: "var(--hud-well)" },
					"&:active": { boxShadow: "0 1px 0 var(--hud-edge)" },
					"&:focus-visible": { outline: "3px solid var(--hud-accent)", outlineOffset: "2px" },
					'&[aria-pressed="true"]': {
						borderColor: "var(--tile)",
						background: "color-mix(in oklch, var(--tile) 18%, transparent)",
						boxShadow: "0 3px 0 var(--tile-deep)",
					},
					"@media (prefers-reduced-motion: reduce)": {
						transition: "none",
						"&:hover, &:active": { filter: "none" },
					},
				})}
			>
				<span
					mix={css({
						display: "grid",
						placeItems: "center",
						inlineSize: "3.25rem",
						blockSize: "3.25rem",
						borderRadius: "12px",
						background:
							"radial-gradient(circle at 50% 35%, rgba(255,255,255,0.9), rgba(255,255,255,0.35) 70%)",
						boxShadow: "inset 0 -3px 0 rgba(0,0,0,0.06)",
					})}
				>
					{lanes === undefined ? (
						<Art name={art} size={40} />
					) : (
						<RoadSection lanes={lanes.each} divided={lanes.divided} />
					)}
				</span>
				<span
					mix={css({
						fontSize: "0.75rem",
						fontWeight: "700",
						lineHeight: "1.15",
						textAlign: "center",
						textWrap: "balance",
					})}
				>
					{name}
				</span>
				{detail === undefined ? null : (
					<span
						data-detail
						mix={css({
							fontSize: "0.6875rem",
							lineHeight: "1.15",
							textAlign: "center",
							fontVariantNumeric: "tabular-nums",
							color: "var(--hud-muted)",
						})}
					>
						{detail}
					</span>
				)}
				{price === undefined ? null : (
					<span
						mix={css({
							fontFamily: DISPLAY_FONT,
							fontSize: "0.75rem",
							fontWeight: "800",
							fontVariantNumeric: "tabular-nums",
							padding: "0.0625rem 0.5rem",
							borderRadius: "999px",
							color: "#5b3d00",
							background: "linear-gradient(180deg, #ffe27a, #ffc94a)",
							boxShadow: "inset 0 -1.5px 0 rgba(0,0,0,0.12)",
						})}
					>
						{price}
					</span>
				)}
				{running === undefined ? null : (
					<span
						data-running
						data-over={running.over ? "" : undefined}
						mix={css({
							fontSize: "0.6875rem",
							fontWeight: "700",
							lineHeight: "1.15",
							textAlign: "center",
							fontVariantNumeric: "tabular-nums",
							color: "var(--hud-muted)",
							"&[data-over]": { color: "#b3261e" },
						})}
					>
						{running.text}
					</span>
				)}
				{shortcut === undefined ? null : (
					<span
						mix={css({
							position: "absolute",
							insetBlockStart: "0.25rem",
							insetInlineEnd: "0.25rem",
						})}
					>
						<Keyboard>{shortcut}</Keyboard>
					</span>
				)}
			</button>
		);
	};
}

/** A titled group inside a flyout, such as one network with its plants, lines and view. */
export function FlyoutGroup(handle: Handle<{ art?: ArtName; title: string; children: RemixNode }>) {
	return () => (
		<section mix={css({ display: "grid", gap: "0.5rem" })}>
			<h3
				mix={css({
					display: "flex",
					alignItems: "center",
					gap: "0.375rem",
					margin: "0",
					fontFamily: DISPLAY_FONT,
					fontSize: "0.875rem",
					fontWeight: "800",
				})}
			>
				{handle.props.art === undefined ? null : <Art name={handle.props.art} size={22} />}
				{handle.props.title}
			</h3>
			{handle.props.children}
		</section>
	);
}

/** A quiet line inside a flyout for something listed but not picked, such as a line design. */
export function FlyoutNote(handle: Handle<{ name: string; detail: string }>) {
	return () => (
		<div
			mix={css({
				display: "flex",
				justifyContent: "space-between",
				gap: "0.75rem",
				padding: "0.375rem 0.625rem",
				borderRadius: "10px",
				background: "var(--hud-well)",
				fontSize: "0.75rem",
			})}
		>
			<span>{handle.props.name}</span>
			<span mix={css({ color: "var(--hud-muted)", fontVariantNumeric: "tabular-nums" })}>
				{handle.props.detail}
			</span>
		</div>
	);
}

/**
 * A window the player opened over the map, with a painted title bar and a close button that
 * carries `data-close`, so the game decides what closing means. Windows never trap focus.
 */
export function HudWindow(
	handle: Handle<{
		id: string;
		art: ArtName;
		title: string;
		closeLabel: string;
		children: RemixNode;
	}>,
) {
	return () => {
		let { art, children, closeLabel, id, title } = handle.props;
		return (
			<dialog
				open
				aria-labelledby={`${id}-title`}
				style={paint(art)}
				mix={[
					hudSurface(),
					css({
						position: "relative",
						inset: "auto",
						margin: "0",
						padding: "0",
						inlineSize: "100%",
						maxBlockSize: "100%",
						borderRadius: "18px",
						overflow: "hidden",
						display: "grid",
						gridTemplateRows: "auto minmax(0, 1fr)",
						pointerEvents: "auto",
						animation: "hud-window-in 180ms ease-out",
						"@keyframes hud-window-in": {
							from: { transform: "translateY(8px) scale(0.97)", opacity: "0" },
							to: { transform: "none", opacity: "1" },
						},
						"@media (prefers-reduced-motion: reduce)": { animation: "none" },
					}),
				]}
			>
				<header
					mix={css({
						display: "flex",
						alignItems: "center",
						gap: "0.5rem",
						padding: HUD_INSET,
						color: "#fff",
						background: "linear-gradient(180deg, var(--tile), var(--tile-deep))",
						boxShadow: "inset 0 -2px 0 rgba(0,0,0,0.15)",
					})}
				>
					<Art name={art} size={24} />
					<h2
						id={`${id}-title`}
						mix={css({
							flex: "1",
							margin: "0",
							fontFamily: DISPLAY_FONT,
							fontSize: "1rem",
							fontWeight: "800",
							textShadow: "0 1px 0 rgba(0,0,0,0.25)",
						})}
					>
						{title}
					</h2>
					<button
						type="button"
						data-close={id}
						aria-label={closeLabel}
						title={`${closeLabel} (Esc)`}
						mix={css({
							display: "grid",
							placeItems: "center",
							inlineSize: "1.75rem",
							blockSize: "1.75rem",
							border: "0",
							borderRadius: "8px",
							color: "#fff",
							fontSize: "1rem",
							fontWeight: "900",
							background: "rgba(0,0,0,0.2)",
							cursor: "pointer",
							"&:hover": { background: "rgba(0,0,0,0.32)" },
							"&:focus-visible": { outline: "3px solid #fff", outlineOffset: "1px" },
						})}
					>
						✕
					</button>
				</header>
				<div
					mix={css({
						overflowY: "auto",
						padding: HUD_INSET,
						display: "grid",
						alignContent: "start",
						gap: HUD_INSET,
						fontSize: "0.8125rem",
					})}
				>
					{children}
				</div>
			</dialog>
		);
	};
}

/**
 * The bar floating along the window's bottom edge, in three areas: the city, its figures and
 * the clock. It writes its own height to `--hud-status`, so pieces above it clear it when it wraps.
 */
export function StatusBar(handle: Handle<{ label: string; children: RemixNode }>) {
	return () => (
		<footer
			aria-label={handle.props.label}
			mix={[
				hudSurface(),
				css({
					position: "absolute",
					insetInline: HUD_INSET,
					insetBlockEnd: HUD_INSET,
					display: "flex",
					flexWrap: "wrap",
					alignItems: "center",
					gap: "0.5rem var(--hud-group-gap)",
					padding: HUD_INSET,
					borderRadius: "20px",
					whiteSpace: "nowrap",
					zIndex: "3",
				}),
				ref((node, signal) => {
					let root = node.parentElement;
					if (root === null) return;
					let observer = new ResizeObserver(() => {
						root.style.setProperty(
							"--hud-status",
							`calc(${node.offsetHeight}px + 2 * var(--hud-inset))`,
						);
					});
					observer.observe(node);
					signal.addEventListener("abort", () => observer.disconnect());
				}),
			]}
		>
			{handle.props.children}
		</footer>
	);
}

/**
 * One of the bar's areas, named for screen readers. `end` pushes it to the bar's far side, and
 * the `actions` area (saved state, Game) sits last on wide bars and beside the city on phones.
 */
export function BarArea(
	handle: Handle<{ label: string; end?: boolean; actions?: boolean; children: RemixNode }>,
) {
	return () => (
		<div
			role="group"
			aria-label={handle.props.label}
			mix={css({
				display: "flex",
				flexWrap: "wrap",
				alignItems: "center",
				gap: "var(--hud-item-gap)",
				marginInlineStart: handle.props.end === true ? "auto" : undefined,
				order: handle.props.actions === true ? "1" : undefined,
				"@media (max-width: 560px)":
					handle.props.actions === true ? { order: "0", marginInlineStart: "auto" } : {},
			})}
		>
			{handle.props.children}
		</div>
	);
}

/**
 * The city's name at the bar's start; it opens the City window. Flat, with the bar's inner
 * radius, and as wide as the name, so the name is never cut.
 */
export function CityBadge(handle: Handle<{ name: string; label: string; pressed: boolean }>) {
	return () => (
		<button
			type="button"
			data-window="city"
			aria-pressed={handle.props.pressed}
			title={handle.props.label}
			mix={css({
				display: "flex",
				alignItems: "center",
				gap: "0.5rem",
				flexShrink: "0",
				blockSize: "2.25rem",
				padding: "0 0.75rem 0 0.5rem",
				border: "1px solid var(--hud-edge)",
				borderRadius: "8px",
				color: "var(--hud-ink)",
				background: "var(--hud-well)",
				font: "inherit",
				cursor: "pointer",
				transition: "background 120ms, border-color 120ms",
				"&:hover": { borderColor: "var(--hud-muted)" },
				'&[aria-pressed="true"]': {
					borderColor: "var(--hud-accent)",
					background: "color-mix(in oklch, var(--hud-accent) 16%, transparent)",
				},
				"&:focus-visible": { outline: "3px solid var(--hud-accent)", outlineOffset: "2px" },
				"@media (prefers-reduced-motion: reduce)": { transition: "none" },
			})}
		>
			<span mix={css({ display: "var(--hud-badge-icon)" })}>
				<TileIcon art="city" />
			</span>
			<strong
				mix={css({
					fontFamily: DISPLAY_FONT,
					fontSize: "var(--hud-value-size)",
					fontWeight: "900",
				})}
			>
				{handle.props.name}
			</strong>
		</button>
	);
}

/** A white drawing on a small tile of its category's colour, legible on the bar in either theme. */
function TileIcon(handle: Handle<{ art: ArtName }>) {
	return () => (
		<span
			style={paint(handle.props.art)}
			mix={css({
				display: "grid",
				placeItems: "center",
				inlineSize: "1.5rem",
				blockSize: "1.5rem",
				flexShrink: "0",
				borderRadius: "6px",
				background: "linear-gradient(180deg, var(--tile), var(--tile-deep))",
			})}
		>
			<Art name={handle.props.art} size={18} />
		</span>
	);
}

/** Text only screen readers read, such as a figure's label beside its picture. */
export function visuallyHidden() {
	return css({
		position: "absolute",
		inlineSize: "1px",
		blockSize: "1px",
		overflow: "hidden",
		clipPath: "inset(50%)",
		whiteSpace: "nowrap",
	});
}

/**
 * A figure on the status bar: its picture and value. The label is the tooltip and the figure's
 * accessible name, so the bar stays short in any language.
 */
export function Stat(
	handle: Handle<{
		art: ArtName;
		label: string;
		value: string;
		/** The figure in full, for the tooltip and screen readers, when `value` is shortened. */
		exact?: string;
		tone?: "up" | "down";
		/** Values the chip keeps room for, so it holds its width while the value changes. */
		reserve?: ReadonlyArray<string>;
	}>,
) {
	return () => {
		let { art, exact, label, reserve = [], tone, value } = handle.props;
		return (
			<div
				title={exact === undefined ? label : `${label}: ${exact}`}
				data-stat=""
				mix={css({
					display: "flex",
					alignItems: "center",
					gap: "0.375rem",
					flexShrink: "0",
					blockSize: "2.25rem",
					paddingInline: "var(--hud-chip-pad)",
					borderRadius: "8px",
					background: "var(--hud-well)",
				})}
			>
				<Art name={art} size={20} />
				<span mix={visuallyHidden()}>
					{exact === undefined ? `${label}: ` : `${label}: ${exact}`}
				</span>
				<span
					mix={css({
						fontFamily: DISPLAY_FONT,
						fontSize: "var(--hud-value-size)",
						fontWeight: "900",
						fontVariantNumeric: "tabular-nums",
						color: tone === "down" ? "#e5484d" : "inherit",
						display: "inline-grid",
						justifyItems: "start",
						"& > *": { gridArea: "1 / 1" },
					})}
				>
					<span aria-hidden={exact === undefined ? undefined : "true"}>{value}</span>
					{reserve.map((wide) => (
						<span key={wide} aria-hidden="true" mix={css({ visibility: "hidden" })}>
							{wide}
						</span>
					))}
				</span>
			</div>
		);
	};
}

/** Where the autosave stands: written, being written, or refused by the browser's storage. */
export type SaveState = "saved" | "saving" | "failed";

/**
 * The autosave's mark at the bar's end: a picture whose tooltip and name say when it saved, a
 * quieter one while it saves, and, when the browser refused the save, a button that tries again.
 */
export function SavedMark(handle: Handle<{ label: string; state?: SaveState }>) {
	return () => {
		let { label, state = "saved" } = handle.props;
		let box = css({
			display: "grid",
			placeItems: "center",
			inlineSize: "2.25rem",
			blockSize: "2.25rem",
			flexShrink: "0",
			padding: "0",
			border: "0",
			borderRadius: "8px",
			background: "var(--hud-well)",
			color: "inherit",
		});
		if (state === "failed") {
			return (
				<button
					type="button"
					data-retry-save=""
					aria-label={label}
					title={label}
					mix={[
						box,
						css({
							cursor: "pointer",
							background: "color-mix(in oklch, #e5484d 18%, transparent)",
							"&:hover": { background: "color-mix(in oklch, #e5484d 28%, transparent)" },
							"&:focus-visible": { outline: "3px solid var(--hud-accent)", outlineOffset: "2px" },
						}),
					]}
				>
					<Art name="save-failed" size={20} />
				</button>
			);
		}
		return (
			<span role="img" aria-label={label} title={label} mix={box}>
				<Art name={state === "saving" ? "saving" : "saved"} size={20} />
			</span>
		);
	};
}

/**
 * A button on the bar that opens a menu above it, such as the Game menu. The menu's edge lines
 * up with the bar's and keeps the HUD's gap above it, whichever bar button opens it.
 */
export function BarMenu(
	handle: Handle<{ id: string; art: ArtName; label: string; children: RemixNode }>,
) {
	return () => {
		let { art, children, id, label } = handle.props;
		return (
			<>
				<button
					type="button"
					aria-label={label}
					title={label}
					commandfor={id}
					command="toggle-popover"
					mix={css({
						display: "grid",
						placeItems: "center",
						inlineSize: "2.25rem",
						blockSize: "2.25rem",
						flexShrink: "0",
						padding: "0",
						border: "1px solid var(--hud-edge)",
						borderRadius: "8px",
						background: "var(--hud-well)",
						cursor: "pointer",
						transition: "border-color 120ms",
						"&:hover, &:has(+ :popover-open)": { borderColor: "var(--hud-muted)" },
						"&:focus-visible": { outline: "3px solid var(--hud-accent)", outlineOffset: "2px" },
						"@media (prefers-reduced-motion: reduce)": { transition: "none" },
					})}
				>
					<TileIcon art={art} />
				</button>
				<Popover
					id={id}
					placement="top-end"
					aria-label={label}
					mix={[
						hudSurface(),
						css({
							"--ui-popover-offset": `calc(2 * ${HUD_INSET} + 1px)`,
							marginInlineEnd: `calc(-1 * (${HUD_INSET} + 1px))`,
							borderRadius: "20px",
							padding: HUD_INSET,
							inlineSize: "min(20rem, calc(100vw - 2rem))",
							maxBlockSize: "min(32rem, calc(100dvh - 8rem))",
							overflowY: "auto",
							whiteSpace: "normal",
						}),
					]}
				>
					{children}
				</Popover>
			</>
		);
	};
}

/** The bar width under which the pace control folds its speeds into one menu. */
const PACE_FOLD = "(max-width: 900px)";

/**
 * The pace control: chunky segments for pause and each speed, the running one sunk in. On a
 * narrow bar the speeds fold into its `PaceMenu`, and pause stays one tap away beside it.
 */
export function PaceControl(handle: Handle<{ label: string; children: RemixNode }>) {
	return () => (
		<div
			role="group"
			aria-label={handle.props.label}
			data-pace
			style={paint("inspect")}
			mix={css({
				display: "flex",
				flexShrink: "0",
				gap: "0.1875rem",
				padding: "0.1875rem",
				borderRadius: "8px",
				background: "var(--hud-well)",
				[`@media ${PACE_FOLD}`]: { '& > [data-speed]:not([data-speed="0"])': { display: "none" } },
			})}
		>
			{handle.props.children}
		</div>
	);
}

/**
 * The pace control's folded speeds: a segment showing the running speed that opens the speeds as
 * a menu above the bar, shown only on a narrow bar; picking a speed closes the menu.
 */
export function PaceMenu(
	handle: Handle<{ id: string; label: string; current: RemixNode; children: RemixNode }>,
) {
	return () => {
		let { children, current, id, label } = handle.props;
		return (
			<>
				<button
					type="button"
					aria-label={label}
					title={label}
					commandfor={id}
					command="toggle-popover"
					data-pace-menu
					mix={css({
						display: "none",
						alignItems: "center",
						gap: "0.25rem",
						minInlineSize: "var(--hud-pace)",
						blockSize: "1.875rem",
						padding: "0 var(--hud-pace-pad)",
						border: "0",
						borderRadius: "6px",
						fontFamily: DISPLAY_FONT,
						fontSize: "0.875rem",
						fontWeight: "900",
						color: "var(--hud-ink)",
						background: "transparent",
						cursor: "pointer",
						"&:hover, &:has(+ :popover-open)": { background: "var(--hud-well)" },
						"&:focus-visible": { outline: "3px solid var(--hud-accent)", outlineOffset: "1px" },
						[`@media ${PACE_FOLD}`]: { display: "inline-flex" },
					})}
				>
					{current}
					<span aria-hidden="true" mix={css({ fontSize: "0.625rem" })}>
						▾
					</span>
				</button>
				<Popover
					id={id}
					placement="top-end"
					aria-label={label}
					mix={[
						hudSurface(),
						on("click", (event) => {
							if (event.target instanceof Element && event.target.closest("[data-speed]") !== null)
								event.currentTarget.hidePopover();
						}),
						css({
							"--ui-popover-offset": `calc(2 * ${HUD_INSET} + 1px)`,
							borderRadius: "14px",
							padding: "0.375rem",
							display: "flex",
							gap: "0.1875rem",
						}),
					]}
				>
					{children}
				</Popover>
			</>
		);
	};
}

/** One segment of the pace control. */
export function PaceButton(
	handle: Handle<{
		label: string;
		title: string;
		pressed: boolean;
		speed: number;
		children: RemixNode;
	}>,
) {
	return () => {
		let { children, label, pressed, speed, title } = handle.props;
		return (
			<button
				type="button"
				aria-label={label}
				aria-pressed={pressed}
				title={title}
				data-speed={speed}
				mix={css({
					minInlineSize: "var(--hud-pace)",
					blockSize: "1.875rem",
					padding: "0 var(--hud-pace-pad)",
					border: "0",
					borderRadius: "6px",
					fontFamily: DISPLAY_FONT,
					fontSize: "0.875rem",
					fontWeight: "900",
					fontVariantNumeric: "tabular-nums",
					color: "var(--hud-ink)",
					background: "transparent",
					cursor: "pointer",
					transition: "background 100ms",
					"&:hover": { background: "var(--hud-well)" },
					"&:active": { filter: "brightness(0.92)" },
					"&:focus-visible": { outline: "3px solid var(--hud-accent)", outlineOffset: "1px" },
					'&[aria-pressed="true"]': {
						color: "#fff",
						background: "linear-gradient(180deg, #ff9d52, #f0731f)",
						boxShadow: "0 2px 0 #b8510c, inset 0 1px 0 rgba(255,255,255,0.4)",
					},
					"@media (prefers-reduced-motion: reduce)": { transition: "none" },
				})}
			>
				{children}
			</button>
		);
	};
}

/**
 * The market's appetite for homes, commerce and industry as three bars, each scaled to the
 * largest so the shape reads at a glance; the label carries the counts for screen readers.
 */
export function DemandMeter(
	handle: Handle<{
		label: string;
		bars: ReadonlyArray<{ key: string; letter: string; value: number; color: string }>;
	}>,
) {
	return () => {
		let { bars, label } = handle.props;
		let largest = Math.max(1, ...bars.map((bar) => bar.value));
		return (
			<div
				role="img"
				aria-label={label}
				title={label}
				mix={css({
					display: "flex",
					alignItems: "flex-end",
					flexShrink: "0",
					gap: "0.25rem",
					blockSize: "2.25rem",
					boxSizing: "border-box",
					padding: "0.25rem 0.5rem",
					borderRadius: "8px",
					background: "var(--hud-well)",
				})}
			>
				{bars.map((bar) => (
					<div
						key={bar.key}
						mix={css({ display: "grid", justifyItems: "center", gap: "0.125rem" })}
					>
						<div
							mix={css({
								inlineSize: "0.75rem",
								blockSize: "1.125rem",
								display: "flex",
								alignItems: "flex-end",
								borderRadius: "4px",
								background: "rgba(0,0,0,0.12)",
								overflow: "hidden",
							})}
						>
							<div
								style={{
									"block-size": `${Math.round((Math.max(0, bar.value) / largest) * 100)}%`,
									background: bar.color,
								}}
								mix={css({
									inlineSize: "100%",
									borderRadius: "4px 4px 0 0",
									boxShadow: "inset 0 1.5px 0 rgba(255,255,255,0.45)",
									transition: "block-size 400ms ease-out",
									"@media (prefers-reduced-motion: reduce)": { transition: "none" },
								})}
							/>
						</div>
						<span
							mix={css({
								fontFamily: DISPLAY_FONT,
								fontSize: "0.625rem",
								fontWeight: "900",
								lineHeight: "1",
							})}
						>
							{bar.letter}
						</span>
					</div>
				))}
			</div>
		);
	};
}

/**
 * A one-line notice over the map with an action beside its title, such as the growth notice and
 * its Why? button; the player can wave it away.
 */
export function HintCard(
	handle: Handle<{ title: string; closeLabel: string; dismiss: string; children: RemixNode }>,
) {
	return () => (
		<aside
			style={paint("why")}
			mix={[
				hudSurface(),
				css({
					display: "flex",
					alignItems: "center",
					gap: "0.5rem",
					alignSelf: "flex-start",
					marginBlockStart: "auto",
					"&&": { flexShrink: "0" },
					padding: HUD_INSET,
					borderRadius: "14px",
					borderInlineStart: "6px solid var(--tile)",
					fontSize: "0.8125rem",
				}),
			]}
		>
			<strong mix={css({ fontFamily: DISPLAY_FONT, fontWeight: "900" })}>
				{handle.props.title}
			</strong>
			{handle.props.children}
			<button
				type="button"
				data-dismiss={handle.props.dismiss}
				aria-label={handle.props.closeLabel}
				title={handle.props.closeLabel}
				mix={css({
					inlineSize: "1.5rem",
					blockSize: "1.5rem",
					flexShrink: "0",
					border: "0",
					borderRadius: "8px",
					background: "var(--hud-well)",
					color: "var(--hud-ink)",
					cursor: "pointer",
					"&:focus-visible": { outline: "3px solid var(--hud-accent)" },
				})}
			>
				✕
			</button>
		</aside>
	);
}

/**
 * A chunky game button in the HUD's material: `primary` in the accent's orange, `danger` in
 * red for an action with a price, which it carries in `cost` beside the verb so the price is read
 * before the press. It submits its form with its `name` and `value`, like a plain button.
 */
export function GameButton(
	handle: Handle<{
		tone?: "primary" | "danger";
		name?: string;
		value?: string;
		cost?: string;
		children: RemixNode;
	}>,
) {
	return () => {
		let { tone = "primary", name, value, cost, children } = handle.props;
		let [top, bottom, edge] =
			tone === "danger" ? ["#f25c5c", "#c92a2a", "#8a1c1c"] : ["#ff9d52", "#f0731f", "#b8510c"];
		return (
			<button
				type="submit"
				name={name}
				value={value}
				mix={css({
					display: "inline-flex",
					alignItems: "center",
					gap: "0.5rem",
					minBlockSize: "2.25rem",
					padding: "0.375rem 0.875rem",
					border: "0",
					borderRadius: "10px",
					fontFamily: DISPLAY_FONT,
					fontSize: "0.875rem",
					fontWeight: "900",
					color: "#fff",
					textShadow: "0 1px 0 rgba(0,0,0,0.25)",
					background: `linear-gradient(180deg, ${top}, ${bottom})`,
					boxShadow: `0 3px 0 ${edge}, inset 0 1px 0 rgba(255,255,255,0.4)`,
					cursor: "pointer",
					transition: "transform 80ms, box-shadow 80ms",
					"&:hover": { filter: "brightness(1.06)" },
					"&:active": { transform: "translateY(2px)", boxShadow: `0 1px 0 ${edge}` },
					"&:focus-visible": { outline: "3px solid var(--hud-accent)", outlineOffset: "2px" },
					"@media (prefers-reduced-motion: reduce)": { transition: "none" },
				})}
			>
				<span>{children}</span>
				{cost === undefined ? null : (
					<span
						mix={css({
							padding: "0.0625rem 0.375rem",
							borderRadius: "6px",
							fontSize: "0.75rem",
							background: "rgba(0,0,0,0.22)",
						})}
					>
						{cost}
					</span>
				)}
			</button>
		);
	};
}

/**
 * The stack of short lines over the map's foot: hints, results and notices. It clears the
 * start column and the rail. The end column (the inspector) hangs from the top, so the stack
 * keeps the map's whole width beside the start column and every line stays readable.
 */
export function StatusStack(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<div
			role="status"
			data-status-stack
			mix={css({
				position: "absolute",
				insetInlineStart: HUD_INSET,
				insetInlineEnd: RAIL_WIDTH,
				insetBlockEnd: STATUS_HEIGHT,
				display: "grid",
				gap: "0.25rem",
				justifyItems: "center",
				pointerEvents: "none",
				zIndex: "2",
				":has(> [data-hud-column] > *) > &": {
					insetInlineStart: `calc(2 * ${HUD_INSET} + ${COLUMN_WIDTH})`,
				},
			})}
		>
			{handle.props.children}
		</div>
	);
}

/** One line of the status stack, green when it reports success and red when it reports a refusal. */
export function StatusLine(handle: Handle<{ ok: boolean; children: string }>) {
	return () => (
		<span
			mix={css({
				boxSizing: "border-box",
				minInlineSize: "min(16rem, 100%)",
				maxInlineSize: "min(32rem, 100%)",
				padding: "0.25rem 0.625rem",
				borderRadius: "0.375rem",
				color: "#fff",
				textAlign: "center",
				textWrap: "balance",
				background: handle.props.ok ? "rgba(20, 60, 30, 0.85)" : "rgba(150, 20, 20, 0.9)",
			})}
		>
			{handle.props.children}
		</span>
	);
}
