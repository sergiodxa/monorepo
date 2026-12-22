/**
 * The pieces of the heads-up display that float over the full-window map: the rail of tool
 * categories with their flyouts, the rows a flyout lists, and the status bar's readouts.
 * The game assembles them; each piece only lays out what it is given.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { Button, Keyboard, Popover } from "@sdxc/ui";
import { css } from "remix/component";

/** The rail's width, which the map's own corner controls keep clear of. */
export const RAIL_WIDTH = "3.25rem";

/** The status bar's height, which floating panels keep clear of. */
export const STATUS_HEIGHT = "2.75rem";

/** The translucent surface every floating HUD piece sits on, readable over any part of the map. */
export function hudSurface() {
	return css({
		background: "color-mix(in oklch, var(--ui-bg, Canvas) 88%, transparent)",
		color: "var(--ui-fg, CanvasText)",
		backdropFilter: "blur(10px)",
		boxShadow: "var(--ui-shadow-ring, 0 0 0 1px rgb(0 0 0 / 0.1)), 0 4px 16px rgb(0 0 0 / 0.18)",
		"@media (prefers-reduced-transparency: reduce)": {
			background: "var(--ui-bg, Canvas)",
			backdropFilter: "none",
		},
	});
}

/** The vertical column of category buttons docked at the window's right edge. */
export function Rail(handle: Handle<{ label: string; children: RemixNode }>) {
	return () => (
		<nav
			aria-label={handle.props.label}
			mix={[
				hudSurface(),
				css({
					position: "absolute",
					insetInlineEnd: "0",
					insetBlockStart: "0",
					insetBlockEnd: STATUS_HEIGHT,
					inlineSize: RAIL_WIDTH,
					display: "flex",
					flexDirection: "column",
					alignItems: "center",
					gap: "0.25rem",
					paddingBlock: "0.5rem",
					overflowY: "auto",
					zIndex: "2",
				}),
			]}
		>
			{handle.props.children}
		</nav>
	);
}

/** A thin rule between the rail's building categories and its city and view controls. */
export function RailDivider() {
	return () => (
		<hr
			mix={css({
				inlineSize: "60%",
				margin: "0.375rem 0",
				border: "0",
				borderBlockStart: "1px solid var(--ui-border, #ccc)",
			})}
		/>
	);
}

/**
 * A rail button that acts at once, such as picking the inspector; `pressed` marks it while its
 * mode is on. The label names it for screen readers and in its tooltip.
 */
export function RailAction(
	handle: Handle<{
		label: string;
		icon: RemixNode;
		tool?: string;
		pressed?: boolean;
		shortcut?: string;
	}>,
) {
	return () => {
		let { icon, label, pressed, shortcut, tool } = handle.props;
		return (
			<Button
				type="button"
				variant="ghost"
				aria-label={label}
				data-tool={tool}
				aria-pressed={pressed === undefined ? undefined : pressed}
				title={shortcut === undefined ? label : `${label} (${shortcut})`}
				mix={railButton()}
			>
				{icon}
			</Button>
		);
	};
}

/** The shared look of rail buttons: square, with the accent behind the one whose mode is on. */
function railButton() {
	return css({
		inlineSize: "2.5rem",
		blockSize: "2.5rem",
		'&[aria-pressed="true"], &[data-active]': {
			background: "var(--ui-brand-bg-tint, #dbeafe)",
			color: "var(--ui-brand-fg, #1d4ed8)",
		},
	});
}

/**
 * A rail button that opens a flyout beside the rail; `active` marks it while one of its tools is
 * the current tool. The flyout dismisses on Escape or a click elsewhere.
 */
export function RailFlyout(
	handle: Handle<{
		id: string;
		label: string;
		icon: RemixNode;
		active?: boolean;
		children: RemixNode;
	}>,
) {
	return () => {
		let { active = false, children, icon, id, label } = handle.props;
		return (
			<>
				<Button
					type="button"
					variant="ghost"
					aria-label={label}
					title={label}
					commandfor={id}
					command="toggle-popover"
					data-active={active || undefined}
					mix={railButton()}
				>
					{icon}
				</Button>
				<Popover id={id} placement="left-start" aria-label={label}>
					<div
						mix={css({
							display: "grid",
							gap: "0.125rem",
							padding: "0.5rem",
							minInlineSize: "15rem",
							maxBlockSize: "70dvh",
							overflowY: "auto",
							fontSize: "0.8125rem",
						})}
					>
						<h2
							mix={css({
								margin: "0 0 0.25rem",
								paddingInline: "0.5rem",
								fontSize: "0.75rem",
								fontWeight: "600",
								color: "var(--ui-neutral-fg-muted, #666)",
							})}
						>
							{label}
						</h2>
						{children}
					</div>
				</Popover>
			</>
		);
	};
}

/**
 * One tool in a flyout: its name, its price and its key. The game reads `data-tool` (and
 * `data-design` for a road) from the click, so a row carries what it picks and no handler.
 */
export function ToolRow(
	handle: Handle<{
		tool: string;
		name: string;
		price?: string;
		shortcut?: string;
		design?: string;
		active: boolean;
	}>,
) {
	return () => {
		let { active, design, name, price, shortcut, tool } = handle.props;
		return (
			<button
				type="button"
				data-tool={tool}
				data-design={design}
				aria-pressed={active}
				mix={css({
					display: "grid",
					gridTemplateColumns: "1fr auto 1.75rem",
					alignItems: "center",
					gap: "0.75rem",
					padding: "0.375rem 0.5rem",
					border: "0",
					borderRadius: "0.375rem",
					background: "transparent",
					color: "inherit",
					font: "inherit",
					textAlign: "start",
					cursor: "pointer",
					"&:hover": { background: "var(--ui-neutral-bg-tint, #f4f4f5)" },
					"&:focus-visible": {
						outline: "2px solid var(--ui-ring, #2563eb)",
						outlineOffset: "-2px",
					},
					'&[aria-pressed="true"]': {
						background: "var(--ui-brand-bg-tint, #dbeafe)",
						color: "var(--ui-brand-fg, #1d4ed8)",
					},
				})}
			>
				<span>{name}</span>
				<span
					mix={css({
						fontVariantNumeric: "tabular-nums",
						color: "var(--ui-neutral-fg-muted, #666)",
					})}
				>
					{price ?? ""}
				</span>
				<span mix={css({ justifySelf: "end" })}>
					{shortcut === undefined ? null : <Keyboard>{shortcut}</Keyboard>}
				</span>
			</button>
		);
	};
}

/** The bar docked along the window's bottom edge, holding the city's readouts and the clock. */
export function StatusBar(handle: Handle<{ label: string; children: RemixNode }>) {
	return () => (
		<footer
			aria-label={handle.props.label}
			mix={[
				hudSurface(),
				css({
					position: "absolute",
					insetInline: "0",
					insetBlockEnd: "0",
					blockSize: STATUS_HEIGHT,
					display: "flex",
					alignItems: "center",
					gap: "1.25rem",
					paddingInline: "0.75rem",
					overflowX: "auto",
					whiteSpace: "nowrap",
					fontSize: "0.8125rem",
					zIndex: "2",
				}),
			]}
		>
			{handle.props.children}
		</footer>
	);
}

/** A readout on the status bar: a quiet label over a figure in tabular numbers. */
export function Stat(handle: Handle<{ label: string; children: RemixNode }>) {
	return () => (
		<div mix={css({ display: "grid", lineHeight: "1.15" })}>
			<span mix={css({ fontSize: "0.6875rem", color: "var(--ui-neutral-fg-muted, #666)" })}>
				{handle.props.label}
			</span>
			<span mix={css({ fontVariantNumeric: "tabular-nums", fontWeight: "600" })}>
				{handle.props.children}
			</span>
		</div>
	);
}

/**
 * Three short bars for the market's appetite for homes, commerce and industry, each scaled to
 * the largest so the shape reads at a glance; the label carries the counts for screen readers.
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
				mix={css({ display: "flex", alignItems: "flex-end", gap: "0.25rem", blockSize: "1.75rem" })}
			>
				{bars.map((bar) => (
					<div
						key={bar.key}
						mix={css({ display: "grid", justifyItems: "center", gap: "0.125rem" })}
					>
						<div
							mix={css({
								inlineSize: "0.5rem",
								blockSize: "1rem",
								display: "flex",
								alignItems: "flex-end",
								background: "var(--ui-neutral-bg-tint, #eee)",
								borderRadius: "2px",
							})}
						>
							<div
								mix={css({
									inlineSize: "100%",
									blockSize: `${Math.round((Math.max(0, bar.value) / largest) * 100)}%`,
									background: bar.color,
									borderRadius: "2px",
								})}
							/>
						</div>
						<span mix={css({ fontSize: "0.5625rem", fontWeight: "700", lineHeight: "1" })}>
							{bar.letter}
						</span>
					</div>
				))}
			</div>
		);
	};
}
