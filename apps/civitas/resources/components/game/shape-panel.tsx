/**
 * The panel beside the ground tool once an area is picked: the four ways to shape it, the
 * edge it meets its surroundings with, a slope or a retaining wall, the engine's own figures for
 * the earth it moves, the wall it raises and the tiles it leaves as they stand, and the price on
 * the button, so the player sees what a change costs before paying for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button } from "@sdxc/ui";
import { ToggleButton, ToggleButtonGroup } from "@sdxc/ui/toggle-button";
import { css } from "remix/component";

import type { ShapeSummary } from "~/app/services/simulation/commands";
import type { Rect } from "~/app/services/simulation/geometry";
import type { ShapeBlock, ShapeEdge, ShapeMode } from "~/app/services/simulation/ground-shaping";

import { WALL_PRICE_PER_M2 } from "~/app/services/simulation/ground-shaping";

import type { Locale } from "./language";

/** The modes in the order the panel offers them. */
export const SHAPE_MODES: ReadonlyArray<ShapeMode> = ["level", "raise", "lower", "flatten"];

/** The edges in the order the panel offers them, the engine's default first. */
export const SHAPE_EDGES: ReadonlyArray<ShapeEdge> = ["slope", "wall"];

/** Props of {@link ShapePanel}. */
export interface ShapePanelProps {
	locale: Locale;
	mode: ShapeMode;
	/** How the area meets the ground round it. */
	edge?: ShapeEdge;
	area: Rect;
	/** Metres the area levels to, edited in `level` mode. */
	elevation: number;
	/** Metres of one elevation step, the most the input moves by. */
	step: number;
	/** The engine's preview, once it accepts the change. */
	summary?: ShapeSummary;
	/** What the change costs, in currency units, whether or not the city can pay it. */
	price?: number;
	/** What the city has, in currency units, when that falls short of `price`. */
	balance?: number;
	/** Why the engine refuses the change, for any reason besides its price. */
	refusal?: string;
	/** What the player should know before going ahead, already in words. */
	warnings?: ReadonlyArray<string>;
}

/**
 * The shaping panel. Mode buttons carry `data-shape-mode`, edge buttons `data-shape-edge`, the
 * height input `data-grade-height`,
 * and the actions `data-shape-apply` and `data-shape-cancel`, for the page to handle as they
 * bubble. The apply button names the price, in red and disabled while the city cannot pay it.
 */
export function ShapePanel(handle: Handle<ShapePanelProps>) {
	return () => {
		let { area, balance, elevation, locale, mode, price, refusal, step, summary } = handle.props;
		let { money, t } = locale;
		let warnings = handle.props.warnings ?? [];
		let edge = handle.props.edge ?? "slope";
		let short = balance !== undefined;
		let figure = css({ display: "flex", justifyContent: "space-between", gap: "1rem" });
		return (
			<div
				data-shape-panel
				mix={css({
					display: "grid",
					gap: "0.625rem",
					"@media (pointer: coarse)": { "& button:not(#\\#)": { minBlockSize: "44px" } },
				})}
			>
				<strong>{t("shape.title", { width: area.width, height: area.height })}</strong>
				<ToggleButtonGroup
					aria-label={t("shape.modes")}
					mix={css({ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))" })}
				>
					{SHAPE_MODES.map((each) => (
						<ToggleButton
							key={each}
							type="button"
							size="sm"
							variant="outline"
							aria-pressed={each === mode ? "true" : "false"}
							data-shape-mode={each}
						>
							{t(`shape.${each}`)}
						</ToggleButton>
					))}
				</ToggleButtonGroup>
				<span mix={css({ color: "var(--hud-muted)" })}>{t(`shape.${mode}How`, { step })}</span>
				<ToggleButtonGroup
					aria-label={t("shape.edges")}
					mix={css({ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))" })}
				>
					{SHAPE_EDGES.map((each) => (
						<ToggleButton
							key={each}
							type="button"
							size="sm"
							variant="outline"
							aria-pressed={each === edge ? "true" : "false"}
							data-shape-edge={each}
						>
							{t(`shape.edge.${each}`)}
						</ToggleButton>
					))}
				</ToggleButtonGroup>
				<span mix={css({ color: "var(--hud-muted)" })}>
					{t(`shape.edge.${edge}How`, { price: money(WALL_PRICE_PER_M2) })}
				</span>
				{mode === "level" ? (
					<label mix={css({ display: "flex", alignItems: "center", gap: "0.375rem" })}>
						{t("shape.height")}
						<input
							key={`${area.x},${area.y},${area.width},${area.height}`}
							type="number"
							inputMode="decimal"
							data-grade-height
							step={step}
							defaultValue={String(elevation)}
							mix={css({ inlineSize: "5rem", padding: "0.125rem 0.25rem" })}
						/>
						{t("shape.metres")}
					</label>
				) : null}
				{summary === undefined ? null : (
					<dl data-shape-figures mix={css({ display: "grid", gap: "0.125rem", margin: "0" })}>
						<div mix={figure}>
							<dt>{t("shape.cut")}</dt>
							<dd>{t("shape.volume", { amount: locale.integer(summary.cut) })}</dd>
						</div>
						<div mix={figure}>
							<dt>{t("shape.fill")}</dt>
							<dd>{t("shape.volume", { amount: locale.integer(summary.fill) })}</dd>
						</div>
						{summary.reclaimed > 0 ? (
							<div mix={figure}>
								<dt>{t("shape.reclaimed")}</dt>
								<dd>{t("shape.volume", { amount: locale.integer(summary.reclaimed) })}</dd>
							</div>
						) : null}
						{summary.slope.length > 0 ? (
							<div mix={figure}>
								<dt>{t("shape.slope")}</dt>
								<dd>{t("shape.tiles", { count: summary.slope.length })}</dd>
							</div>
						) : null}
						{summary.wall === undefined || summary.wall.length === 0 ? null : (
							<div mix={figure} data-shape-wall>
								<dt>{t("shape.wall")}</dt>
								<dd>
									{t("shape.wallSize", {
										length: locale.integer(summary.wall.length),
										face: locale.integer(summary.wall.face),
									})}
								</dd>
							</div>
						)}
						{summary.relaid > 0 ? (
							<div mix={figure}>
								<dt>{t("shape.relaid")}</dt>
								<dd>{t("shape.length", { amount: locale.integer(summary.relaid) })}</dd>
							</div>
						) : null}
					</dl>
				)}
				{summary === undefined || summary.blocked.length === 0 ? null : (
					<div data-shape-blocked mix={css({ display: "grid", gap: "0.125rem" })}>
						<span>{t("shape.blocked", { count: summary.blocked.length })}</span>
						<ul mix={css({ margin: "0", paddingInlineStart: "1.25rem" })}>
							{blockedReasons(summary).map(([reason, count]) => (
								<li key={reason} data-shape-block={reason}>
									{`${t(`shape.reasons.${reason}`)} (${locale.integer(count)})`}
								</li>
							))}
						</ul>
					</div>
				)}
				{warnings.map((warning) => (
					<span key={warning} data-shape-warning mix={css({ color: "#e8590c" })}>
						{warning}
					</span>
				))}
				{refusal === undefined ? null : (
					<span data-shape-refusal mix={css({ fontWeight: "700", color: "#b3261e" })}>
						{refusal}
					</span>
				)}
				{balance === undefined ? null : (
					<span data-shape-short mix={css({ color: "#b3261e" })}>
						{t("shape.short", { balance: money(balance) })}
					</span>
				)}
				<div mix={css({ display: "flex", gap: "0.375rem", flexWrap: "wrap" })}>
					<Button
						type="button"
						size="sm"
						color={short ? "danger" : undefined}
						disabled={short || refusal !== undefined || price === undefined}
						data-shape-apply
					>
						{price === undefined
							? t(`shape.${mode}`)
							: t("shape.apply", { verb: t(`shape.${mode}`), amount: money(price) })}
					</Button>
					<Button type="button" size="sm" variant="ghost" data-shape-cancel>
						{t("shape.cancel")}
					</Button>
				</div>
			</div>
		);
	};
}

/** Each reason tiles of the area keep their height, with how many it holds, most first. */
function blockedReasons(summary: ShapeSummary): Array<[ShapeBlock, number]> {
	let counts = new Map<ShapeBlock, number>();
	for (let tile of summary.blocked) counts.set(tile.reason, (counts.get(tile.reason) ?? 0) + 1);
	return [...counts].sort((a, b) => b[1] - a[1]);
}
