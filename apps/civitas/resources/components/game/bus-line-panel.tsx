/**
 * The panel beside the bus line tool: how to draw a line, and while one is drawn the engine's
 * own figures for it (route, stops, fleet, riders, monthly cost, fares and the subsidy between
 * them), so the player weighs a line before buying its buses.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { iife } from "@sdxc/iife";
import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type { BusLinePreview } from "~/app/services/simulation/bus-riders";

import { toUnits } from "~/app/services/simulation/money";

import type { Locale } from "./language";

/** The minutes between buses a line can run at, most frequent first; each divides the hour. */
export const BUS_HEADWAYS: ReadonlyArray<number> = [3, 5, 6, 10, 15, 20, 30, 60];

/** The engine's `frequency`, buses an hour each way, for a bus every `headway` minutes. */
export function frequencyOf(headway: number): number {
	return 60 / headway;
}

/** The headway nearest the engine's buses an hour, so a proposed line opens on the picker. */
export function headwayOf(frequency: number): number {
	let minutes = 60 / Math.max(frequency, 1);
	return BUS_HEADWAYS.reduce((best, headway) =>
		Math.abs(headway - minutes) < Math.abs(best - minutes) ? headway : best,
	);
}

/**
 * The bus line panel, a form the page submits to create the line. Without a `draft` it says how
 * to draw; with one it shows the engine's figures, the headway picker and the line's price.
 * Its buttons carry `data-undo-point` and `data-discard-line` for the page to act on.
 */
export function BusLinePanel(
	handle: Handle<{
		locale: Locale;
		headway: number;
		/** How many junctions the drawing has, so undo shows once there is one to take back. */
		points: number;
		/** Whether the streets advisor proposed the line, so the panel offers to accept or reject it. */
		proposed?: boolean;
		/** Whether the advisor is being asked for a line, so the ask button waits. */
		asking?: boolean;
		/** The advisor's answer when she has no line to propose, in her own words. */
		reply?: string;
		/** The label of the line being edited, so the panel saves changes instead of creating one. */
		editing?: string;
		/** What the engine would charge for the draft, in centavos: the buses it newly needs. */
		price?: number;
		draft?: BusLinePreview;
		refusal?: string;
		/** The engine's reason a draft would carry no one, already in words. */
		unused?: string;
		/** In centavos, what an edit gets back for the buses it no longer needs. */
		refund?: number;
	}>,
) {
	return () => {
		let {
			asking = false,
			draft,
			editing,
			price,
			headway,
			locale,
			points,
			proposed = false,
			refusal,
			refund = 0,
			reply,
			unused,
		} = handle.props;
		let { t } = locale;
		let advisor = t("advisors.people.streets.name").split(" ")[0] ?? "";
		let money = (centavos: number) => locale.money(toUnits(centavos));
		let figure = css({
			display: "flex",
			justifyContent: "space-between",
			gap: "0.75rem",
			"& dd": {
				margin: "0",
				fontVariantNumeric: "tabular-nums",
				fontWeight: "700",
				whiteSpace: "nowrap",
			},
		});
		return (
			<form
				data-bus-line-panel
				aria-label={t("busLine.title")}
				mix={css({ display: "grid", gap: "0.5rem", fontSize: "0.8125rem" })}
			>
				<strong>
					{iife(() => {
						if (editing !== undefined) return t("busLine.editing", { line: editing });
						if (proposed) return t("busLine.proposed", { advisor });
						return t("busLine.title");
					})}
				</strong>
				{draft === undefined ? (
					<span mix={css({ color: "var(--hud-muted)" })}>
						{points === 0 ? t("busLine.how") : t("busLine.next")}
					</span>
				) : (
					<>
						<label mix={css({ display: "flex", alignItems: "center", gap: "0.5rem" })}>
							{t("busLine.headway")}
							<select name="headway" data-bus-headway>
								{BUS_HEADWAYS.map((minutes) => (
									<option key={minutes} value={String(minutes)} selected={minutes === headway}>
										{t("busLine.every", { minutes })}
									</option>
								))}
							</select>
						</label>
						<dl data-bus-line-figures mix={css({ display: "grid", gap: "0.125rem", margin: "0" })}>
							<div mix={figure}>
								<dt>{t("busLine.route")}</dt>
								<dd>{t("busLine.routeValue", { km: draft.km, stops: draft.stops.length })}</dd>
							</div>
							<div mix={figure}>
								<dt>{t("busLine.buses")}</dt>
								<dd>{locale.integer(draft.buses)}</dd>
							</div>
							<div mix={figure}>
								<dt>{t("busLine.riders")}</dt>
								<dd>{t("busLine.perDay", { count: locale.integer(draft.ridersPerDay) })}</dd>
							</div>
							<div mix={figure} data-bus-load={draft.load}>
								<dt>{t("busLine.load")}</dt>
								<dd>{t(`busLine.loads.${draft.load}`)}</dd>
							</div>
							<div mix={figure}>
								<dt>{t("busLine.cost")}</dt>
								<dd>{t("busLine.perMonth", { amount: money(draft.monthly.total) })}</dd>
							</div>
							<div mix={figure}>
								<dt>{t("busLine.fares")}</dt>
								<dd>{t("busLine.perMonth", { amount: money(draft.fares) })}</dd>
							</div>
							<div
								data-bus-line-subsidy
								mix={[
									figure,
									css({
										borderBlockStart: "1px solid color-mix(in srgb, currentColor 20%, transparent)",
										paddingBlockStart: "0.25rem",
									}),
								]}
							>
								<dt>{draft.subsidy > 0 ? t("busLine.subsidy") : t("busLine.profit")}</dt>
								<dd>{t("busLine.perMonth", { amount: money(Math.abs(draft.subsidy)) })}</dd>
							</div>
						</dl>
						{draft.ridersPerDay === 0 ? (
							<span data-bus-line-unused>
								<strong>{t("busLine.unused")}</strong>
								{unused === undefined ? null : ` ${unused}`}
							</span>
						) : null}
						{draft.segments.some((segment) => segment.congested) ? (
							<span data-bus-line-congested mix={css({ color: "#c92a2a" })}>
								{t("busLine.congested")}
							</span>
						) : null}
					</>
				)}
				{reply === undefined ? null : (
					<span data-advisor-reply mix={css({ fontStyle: "italic" })}>
						{`${advisor}: «${reply}»`}
					</span>
				)}
				{draft === undefined || refund <= 0 ? null : (
					<span data-bus-line-refund>{t("busLine.sells", { amount: money(refund) })}</span>
				)}
				{refusal === undefined ? null : (
					<span data-bus-line-refusal mix={css({ fontWeight: "700", color: "#b3261e" })}>
						{refusal}
					</span>
				)}
				<div mix={css({ display: "flex", gap: "0.375rem", flexWrap: "wrap" })}>
					{points === 0 ? (
						<Button type="button" size="sm" variant="outline" data-ask-advisor disabled={asking}>
							{t("busLine.ask", { advisor })}
						</Button>
					) : null}
					{draft === undefined ? null : (
						<Button
							type="submit"
							size="sm"
							variant={draft.ridersPerDay === 0 ? "outline" : "solid"}
						>
							{iife(() => {
								let amount = money(price ?? draft.purchase);
								if (editing !== undefined) {
									return (price ?? 0) > 0 ? t("busLine.saveFor", { amount }) : t("busLine.save");
								}
								return proposed ? t("busLine.accept", { amount }) : t("busLine.create", { amount });
							})}
						</Button>
					)}
					{points === 0 ? null : (
						<Button type="button" size="sm" variant="outline" data-undo-point>
							{t("busLine.undo")}
						</Button>
					)}
					{points === 0 ? null : (
						<Button type="button" size="sm" variant="ghost" data-discard-line>
							{proposed ? t("busLine.reject") : t("busLine.discard")}
						</Button>
					)}
				</div>
			</form>
		);
	};
}
