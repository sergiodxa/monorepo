/**
 * The city's bus lines under the bus tool's panel: each by its number and name in its map
 * colour, with last week's riders and fleet, a button that opens it for editing and a removal
 * the player confirms, since a removed line's buses are sold.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { iife } from "@sdxc/iife";
import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type { BusLine } from "~/app/services/simulation/types";

import { lineLabel, lineNumber } from "~/app/services/simulation/bus-advice";
import { toUnits } from "~/app/services/simulation/money";

import type { Locale } from "./language";

import { busLineColor } from "./bus-route";

/**
 * The lines in number order. Their buttons carry `data-edit-line` and `data-remove-line` with
 * the line's id for the page to act on; removing asks first, inside a disclosure.
 */
export function BusLinesList(
	handle: Handle<{
		locale: Locale;
		lines: Readonly<Record<string, BusLine>>;
		/** In centavos, what removing each line would get back, once the engine has said. */
		refunds?: Readonly<Record<string, number>>;
	}>,
) {
	return () => {
		let { lines, locale, refunds = {} } = handle.props;
		let { t } = locale;
		let sorted = Object.values(lines).sort((a, b) => lineNumber(a) - lineNumber(b));
		if (sorted.length === 0) return null;
		return (
			<section
				data-bus-lines
				aria-label={t("busLine.lines")}
				mix={css({ display: "grid", gap: "0.375rem" })}
			>
				<strong>{t("busLine.lines")}</strong>
				{sorted.map((line) => (
					<div
						key={line.id}
						data-bus-line={line.id}
						mix={css({
							display: "grid",
							gridTemplateColumns: "auto minmax(0, 1fr) auto",
							alignItems: "center",
							columnGap: "0.5rem",
							rowGap: "0.25rem",
							paddingBlock: "0.25rem",
							borderBlockStart: "1px solid color-mix(in srgb, currentColor 15%, transparent)",
						})}
					>
						<span
							aria-hidden="true"
							mix={css({
								inlineSize: "0.75rem",
								blockSize: "0.75rem",
								borderRadius: "999px",
								background: busLineColor({ busLines: lines }, line.id),
							})}
						/>
						<span mix={css({ display: "grid", lineHeight: "1.25" })}>
							<strong>{lineLabel(line)}</strong>
							<span mix={css({ color: "var(--hud-muted)", fontSize: "0.75rem" })}>
								{t("busLine.lineFigures", {
									riders: locale.integer(line.ridersPerDay),
									buses: line.fleet,
								})}
							</span>
						</span>
						<Button type="button" size="sm" variant="outline" data-edit-line={line.id}>
							{t("busLine.edit")}
						</Button>
						<details mix={css({ gridColumn: "2 / -1", "& > summary": { cursor: "pointer" } })}>
							<summary data-remove-summary={line.id}>{t("busLine.remove")}</summary>
							<div mix={css({ display: "grid", gap: "0.375rem", paddingBlockStart: "0.25rem" })}>
								<span data-remove-warning>
									{iife(() => {
										let refund = refunds[line.id];
										if (refund === undefined) return t("busLine.removeWarning");
										return t("busLine.removeRefund", { amount: locale.money(toUnits(refund)) });
									})}
								</span>
								<Button type="button" size="sm" color="danger" data-remove-line={line.id}>
									{t("busLine.removeConfirm", { line: lineLabel(line) })}
								</Button>
							</div>
						</details>
					</div>
				))}
			</section>
		);
	};
}
