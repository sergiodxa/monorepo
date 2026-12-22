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
import { css } from "remix/component";

import type { ArtName } from "./art";

import { Art, CATEGORY_COLORS } from "./art";

/** The rail's width with its margin, which the map's own corner pieces keep clear of. */
export const RAIL_WIDTH = "var(--hud-rail)";

/** The status bar's height with its margin, which floating pieces keep clear of. */
export const STATUS_HEIGHT = "4.25rem";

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
		"--hud-rail": "5rem",
		"--hud-rail-columns": "1",
		"--hud-key": "3rem",
		"@media (max-height: 1040px)": { "--hud-rail": "8.5rem", "--hud-rail-columns": "2" },
		"@media (max-height: 560px)": {
			"--hud-rail": "9.25rem",
			"--hud-rail-columns": "3",
			"--hud-key": "2.375rem",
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
		border: "1.5px solid var(--hud-edge)",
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
 * A chunky game key: a coloured tile with a lip below it that it sinks into when pressed. It
 * lifts on hover, glows while its mode is on, and holds still under reduced motion.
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
		transition: "transform 120ms cubic-bezier(.3,1.6,.5,1), box-shadow 120ms, filter 120ms",
		"&:hover": { transform: "translateY(-2px)", filter: "brightness(1.07) saturate(1.05)" },
		"&:active": {
			transform: "translateY(3px)",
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
			"&:hover, &:active": { transform: "none" },
		},
	});
}

/** The vertical column of category tiles floating at the window's right edge. */
export function Rail(handle: Handle<{ label: string; children: RemixNode }>) {
	return () => (
		<nav
			aria-label={handle.props.label}
			mix={[
				hudSurface(),
				css({
					position: "absolute",
					insetInlineEnd: "0.5rem",
					insetBlockStart: "0.5rem",
					insetBlockEnd: STATUS_HEIGHT,
					inlineSize: "calc(var(--hud-rail) - 1rem)",
					display: "grid",
					gridTemplateColumns: "repeat(var(--hud-rail-columns), var(--hud-key))",
					justifyContent: "center",
					alignContent: "start",
					gap: "0.5rem 0.875rem",
					paddingBlock: "0.625rem 0.75rem",
					borderRadius: "20px",
					overflowY: "auto",
					overflowX: "hidden",
					scrollbarWidth: "none",
					zIndex: "3",
					"@media (max-height: 560px)": { gap: "0.5rem", paddingBlock: "0.5rem" },
				}),
			]}
		>
			{handle.props.children}
		</nav>
	);
}

/** A short rule between the rail's building tiles and its city and view tiles. */
export function RailDivider() {
	return () => (
		<hr
			aria-hidden="true"
			mix={css({
				gridColumn: "1 / -1",
				justifySelf: "center",
				inlineSize: "60%",
				margin: "0.125rem 0",
				border: "0",
				borderBlockStart: "2px dotted var(--hud-edge)",
			})}
		/>
	);
}

/** The tile itself and its caption under it, shared by every rail entry. */
function TileFace(handle: Handle<{ art: ArtName; caption: string }>) {
	return () => (
		<>
			<Art name={handle.props.art} size={30} />
			<span
				aria-hidden="true"
				mix={css({
					position: "absolute",
					insetBlockStart: "calc(100% + 6px)",
					insetInline: "-0.5rem",
					fontFamily: DISPLAY_FONT,
					fontSize: "0.625rem",
					fontWeight: "800",
					lineHeight: "1",
					letterSpacing: "0.01em",
					textAlign: "center",
					color: "var(--hud-ink)",
					whiteSpace: "nowrap",
					overflow: "hidden",
					textOverflow: "ellipsis",
					"@media (max-height: 640px)": { display: "none" },
				})}
			>
				{handle.props.caption}
			</span>
		</>
	);
}

/** The room a tile and its caption take in the rail, shrinking on short screens. */
function tileSlot() {
	return css({
		flexShrink: "0",
		paddingBlockEnd: "1rem",
		"@media (max-height: 640px)": { paddingBlockEnd: "0.25rem" },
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
	}>,
) {
	return () => {
		let { art, caption, label, pressed, shortcut, tool, window } = handle.props;
		return (
			<div mix={tileSlot()}>
				<button
					type="button"
					aria-label={label}
					aria-pressed={pressed}
					title={shortcut === undefined ? label : `${label} (${shortcut})`}
					data-tool={tool}
					data-window={window}
					style={paint(art)}
					mix={[
						gameKey("var(--hud-key)"),
						css({ "@media (max-height: 560px)": { inlineSize: "2.5rem", blockSize: "2.5rem" } }),
					]}
				>
					<TileFace art={art} caption={caption} />
				</button>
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
					mix={[
						gameKey("var(--hud-key)"),
						css({ "@media (max-height: 560px)": { inlineSize: "2.5rem", blockSize: "2.5rem" } }),
					]}
				>
					<TileFace art={art} caption={caption} />
				</button>
				<Popover
					id={id}
					placement="left-start"
					aria-label={label}
					style={paint(art)}
					mix={[
						hudSurface(),
						css({
							"--ui-popover-offset": "0.875rem",
							borderRadius: "18px",
							padding: "0",
							overflow: "hidden",
							inlineSize: "min(23rem, calc(100vw - 7rem))",
							maxBlockSize: "min(36rem, calc(100dvh - 6rem))",
							transformOrigin: "right top",
							transition:
								"transform 160ms cubic-bezier(.3,1.5,.5,1), opacity 120ms, display 160ms allow-discrete, overlay 160ms allow-discrete",
							"@starting-style": { transform: "scale(0.92) translateX(8px)", opacity: "0" },
							"@media (prefers-reduced-motion: reduce)": { transition: "none" },
						}),
					]}
				>
					<div
						mix={css({
							display: "grid",
							gridTemplateRows: "auto minmax(0, 1fr)",
							maxBlockSize: "inherit",
						})}
					>
						<header
							mix={css({
								display: "flex",
								alignItems: "center",
								gap: "0.625rem",
								padding: "0.625rem 0.875rem",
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
							mix={css({ overflowY: "auto", padding: "0.75rem", display: "grid", gap: "0.75rem" })}
						>
							{children}
						</div>
					</div>
				</Popover>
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
		shortcut?: string;
		design?: string;
		active: boolean;
	}>,
) {
	return () => {
		let { active, art, design, name, price, shortcut, tool } = handle.props;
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
					padding: "0.625rem 0.375rem 0.5rem",
					border: "2px solid var(--hud-edge)",
					borderRadius: "14px",
					background: "var(--hud-well)",
					color: "var(--hud-ink)",
					font: "inherit",
					cursor: "pointer",
					boxShadow: "0 3px 0 var(--hud-edge)",
					transition:
						"transform 110ms cubic-bezier(.3,1.6,.5,1), box-shadow 110ms, border-color 110ms",
					"&:hover": { transform: "translateY(-2px)", borderColor: "var(--tile)" },
					"&:active": { transform: "translateY(2px)", boxShadow: "0 1px 0 var(--hud-edge)" },
					"&:focus-visible": { outline: "3px solid var(--hud-accent)", outlineOffset: "2px" },
					'&[aria-pressed="true"]': {
						borderColor: "var(--tile)",
						background: "color-mix(in oklch, var(--tile) 18%, transparent)",
						boxShadow: "0 3px 0 var(--tile-deep)",
					},
					"@media (prefers-reduced-motion: reduce)": {
						transition: "none",
						"&:hover, &:active": { transform: "none" },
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
					<Art name={art} size={40} />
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
						animation: "hud-window-in 180ms cubic-bezier(.3,1.4,.5,1)",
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
						padding: "0.5rem 0.5rem 0.5rem 0.75rem",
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
						padding: "0.75rem 0.875rem 0.875rem",
						display: "grid",
						alignContent: "start",
						gap: "0.875rem",
						fontSize: "0.8125rem",
					})}
				>
					{children}
				</div>
			</dialog>
		);
	};
}

/** The bar floating along the window's bottom edge with the city's readouts and the clock. */
export function StatusBar(handle: Handle<{ label: string; children: RemixNode }>) {
	return () => (
		<footer
			aria-label={handle.props.label}
			mix={[
				hudSurface(),
				css({
					position: "absolute",
					insetInline: "0.5rem",
					insetBlockEnd: "0.5rem",
					blockSize: "3.25rem",
					display: "flex",
					alignItems: "center",
					gap: "0.75rem",
					paddingInline: "0.5rem 0.75rem",
					borderRadius: "18px",
					overflowX: "auto",
					overflowY: "hidden",
					scrollbarWidth: "none",
					whiteSpace: "nowrap",
					zIndex: "3",
					"@media (max-width: 900px)": { gap: "0.5rem" },
				}),
			]}
		>
			{handle.props.children}
		</footer>
	);
}

/** The city's badge at the bar's start, its name in the display face; it opens the City window. */
export function CityBadge(handle: Handle<{ name: string; label: string; pressed: boolean }>) {
	return () => (
		<button
			type="button"
			data-window="city"
			aria-pressed={handle.props.pressed}
			title={handle.props.label}
			style={paint("city")}
			mix={css({
				border: "0",
				font: "inherit",
				textAlign: "start",
				cursor: "pointer",
				transition: "transform 120ms cubic-bezier(.3,1.6,.5,1), filter 120ms",
				"&:hover": { filter: "brightness(1.08)" },
				"&:active": { transform: "translateY(2px)" },
				'&[aria-pressed="true"]': { outline: "3px solid #fff", outlineOffset: "2px" },
				"&:focus-visible": { outline: "3px solid var(--hud-accent)", outlineOffset: "3px" },
				"@media (prefers-reduced-motion: reduce)": {
					transition: "none",
					"&:active": { transform: "none" },
				},
				display: "flex",
				alignItems: "center",
				gap: "0.5rem",
				flexShrink: "1",
				minInlineSize: "0",
				maxInlineSize: "22rem",
				padding: "0.25rem 0.75rem 0.25rem 0.25rem",
				"@media (max-width: 900px)": { maxInlineSize: "12rem" },
				borderRadius: "14px",
				color: "#fff",
				background: "linear-gradient(180deg, var(--tile), var(--tile-deep))",
				boxShadow:
					"0 3px 0 color-mix(in oklch, var(--tile-deep) 80%, black), inset 0 1px 0 rgba(255,255,255,0.35)",
			})}
		>
			<span
				mix={css({
					display: "grid",
					placeItems: "center",
					inlineSize: "2.25rem",
					blockSize: "2.25rem",
					borderRadius: "10px",
					background: "rgba(0,0,0,0.18)",
					flexShrink: "0",
				})}
			>
				<Art name="city" size={26} />
			</span>
			<strong
				mix={css({
					fontFamily: DISPLAY_FONT,
					fontSize: "1.0625rem",
					fontWeight: "900",
					letterSpacing: "0.005em",
					textShadow: "0 1px 0 rgba(0,0,0,0.25)",
					overflow: "hidden",
					textOverflow: "ellipsis",
				})}
			>
				{handle.props.name}
			</strong>
		</button>
	);
}

/**
 * A readout chip on the status bar: a small picture and a figure in the display face. The
 * figure is keyed by its text, so each change replays a short pop that reduced motion skips.
 */
export function Stat(
	handle: Handle<{
		art: ArtName;
		label: string;
		value: string;
		tone?: "up" | "down";
		wide?: boolean;
	}>,
) {
	return () => {
		let { art, label, tone, value, wide = false } = handle.props;
		return (
			<div
				title={label}
				mix={css({
					display: "flex",
					alignItems: "center",
					gap: "0.375rem",
					flexShrink: "0",
					padding: "0.25rem 0.625rem 0.25rem 0.375rem",
					borderRadius: "12px",
					background: "var(--hud-well)",
					boxShadow: "inset 0 1.5px 0 rgba(0,0,0,0.06)",
					"@media (max-width: 900px)": wide ? { display: "none" } : {},
				})}
			>
				<Art name={art} size={22} />
				<span mix={css({ display: "grid", lineHeight: "1.05" })}>
					<span
						mix={css({
							fontSize: "0.625rem",
							fontWeight: "700",
							textTransform: "uppercase",
							letterSpacing: "0.04em",
							color: "var(--hud-muted)",
							"@media (max-width: 900px)": {
								position: "absolute",
								inlineSize: "1px",
								blockSize: "1px",
								overflow: "hidden",
								clipPath: "inset(50%)",
							},
						})}
					>
						{label}
					</span>
					<span
						key={value}
						mix={css({
							fontFamily: DISPLAY_FONT,
							fontSize: "1rem",
							fontWeight: "900",
							fontVariantNumeric: "tabular-nums",
							color: tone === "down" ? "#e5484d" : "inherit",
							animation: "hud-stat-pop 320ms cubic-bezier(.3,1.6,.5,1)",
							"@keyframes hud-stat-pop": {
								"0%": { transform: "scale(1.18)", color: tone === "down" ? "#e5484d" : "#27a35a" },
								"100%": { transform: "scale(1)" },
							},
							"@media (prefers-reduced-motion: reduce)": { animation: "none" },
						})}
					>
						{value}
					</span>
				</span>
			</div>
		);
	};
}

/** The pace control: chunky segments for pause and each speed, the running one sunk in. */
export function PaceControl(handle: Handle<{ label: string; children: RemixNode }>) {
	return () => (
		<div
			role="group"
			aria-label={handle.props.label}
			style={paint("inspect")}
			mix={css({
				display: "flex",
				flexShrink: "0",
				gap: "0.1875rem",
				padding: "0.1875rem",
				borderRadius: "12px",
				background: "var(--hud-well)",
			})}
		>
			{handle.props.children}
		</div>
	);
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
					minInlineSize: "2.125rem",
					blockSize: "2.125rem",
					padding: "0 0.375rem",
					border: "0",
					borderRadius: "9px",
					fontFamily: DISPLAY_FONT,
					fontSize: "0.875rem",
					fontWeight: "900",
					fontVariantNumeric: "tabular-nums",
					color: "var(--hud-ink)",
					background: "transparent",
					cursor: "pointer",
					transition: "transform 100ms",
					"&:hover": { background: "var(--hud-well)" },
					"&:active": { transform: "translateY(1px)" },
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
					padding: "0.25rem 0.5rem",
					borderRadius: "12px",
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
								blockSize: "1.625rem",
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
									transition: "block-size 400ms cubic-bezier(.3,1.4,.5,1)",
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

/** A small card over the map that the player can wave away, such as the growth hint. */
export function HintCard(
	handle: Handle<{ title: string; closeLabel: string; dismiss: string; children: RemixNode }>,
) {
	return () => (
		<aside
			style={paint("why")}
			mix={[
				hudSurface(),
				css({
					position: "relative",
					borderRadius: "14px",
					borderInlineStart: "6px solid var(--tile)",
					fontSize: "0.8125rem",
					"& p": { margin: "0" },
					"& > details > summary": {
						display: "flex",
						alignItems: "center",
						gap: "0.5rem",
						padding: "0.5rem 2.5rem 0.5rem 0.75rem",
						cursor: "pointer",
						listStyle: "none",
						fontFamily: DISPLAY_FONT,
						fontWeight: "900",
					},
					"& > details > summary::-webkit-details-marker": { display: "none" },
					"& > details > summary::after": { content: '"▸"', color: "var(--hud-muted)" },
					"& > details[open] > summary::after": { content: '"▾"' },
					"& > details > summary:focus-visible": {
						outline: "3px solid var(--hud-accent)",
						outlineOffset: "-3px",
						borderRadius: "14px",
					},
					"& > details > div": {
						display: "grid",
						gap: "0.375rem",
						padding: "0 0.75rem 0.625rem",
						maxBlockSize: "40dvh",
						overflowY: "auto",
					},
				}),
			]}
		>
			<details>
				<summary>{handle.props.title}</summary>
				<div>{handle.props.children}</div>
			</details>
			<button
				type="button"
				data-dismiss={handle.props.dismiss}
				aria-label={handle.props.closeLabel}
				title={handle.props.closeLabel}
				mix={css({
					position: "absolute",
					insetBlockStart: "0.375rem",
					insetInlineEnd: "0.375rem",
					inlineSize: "1.5rem",
					blockSize: "1.5rem",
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
