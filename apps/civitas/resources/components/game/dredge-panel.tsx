/**
 * The panel shown before paying for a dredge: the stretch, its price and time, each reach's water
 * now and once the lifted bed stops fouling it, and a warning when the city's outfalls would foul
 * it again within a few years. Its buttons the page reads by value: `build` or `cancel`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { iife } from "@sdxc/iife";
import { Button } from "@sdxc/ui";
import { css } from "remix/component";

import type { DredgeOutlook } from "~/app/services/simulation/river-quality";

import type { Locale } from "./language";

import { GameButton } from "./hud";

/**
 * The dredge waiting for the player's answer: the dragged columns, and the engine's outlook once
 * it answers, null for a drag that reaches no river.
 */
export interface Dredging {
	from: number;
	to: number;
	answered: boolean;
	outlook: DredgeOutlook | null;
}

/** Milligrams a litre to one decimal, as the river's card reads them. */
function mgPerLitre(locale: Locale, value: number): string {
	return new Intl.NumberFormat(locale.tag, { maximumFractionDigits: 1 }).format(value);
}

/** The least change in a stretch's organic matter, in mg/L, that the panel counts as an improvement. */
const NOTICEABLE = 0.05;

/** The stretches the dredge improves, dirtiest first; empty where the water is already clean. */
export function improvedReaches(outlook: DredgeOutlook): DredgeOutlook["reaches"] {
	return outlook.reaches
		.filter((reach) => reach.now - reach.after >= NOTICEABLE)
		.sort((a, b) => b.now - a.now);
}

/** The warning that the bed fouls again, naming the outfall's neighbourhood when it has one. */
export function refoulLine(locale: Locale, refouls: NonNullable<DredgeOutlook["refouls"]>): string {
	let years = Math.max(1, Math.round(refouls.years));
	if (refouls.neighbourhood === "") return locale.t("dredge.refoulsCity", { years });
	return locale.t("dredge.refouls", { years, neighbourhood: refouls.neighbourhood });
}

/** The dredge's panel: waiting, no river under the drag, or the outlook with its answers. */
export function DredgePanel(handle: Handle<{ locale: Locale; dredging: Dredging }>) {
	return () => {
		let { locale, dredging } = handle.props;
		let { t } = locale;
		let { outlook } = dredging;
		return (
			<form
				data-dredge-panel
				mix={css({ display: "grid", gap: "0.5rem", margin: "0", maxInlineSize: "26rem" })}
			>
				<strong>{t("dredge.title")}</strong>
				{outlook === null ? (
					<span>{dredging.answered ? t("dredge.noRiver") : t("dredge.measuring")}</span>
				) : (
					<>
						<span data-dredge-summary>
							{t("dredge.summary", {
								stretches: outlook.to - outlook.from + 1,
								cost: locale.money(outlook.cost),
								days: outlook.days,
							})}
						</span>
						{iife(() => {
							let improved = improvedReaches(outlook);
							let worst = improved[0];
							if (worst === undefined) {
								return <span data-dredge-effect>{t("dredge.alreadyClean")}</span>;
							}
							return (
								<>
									<span data-dredge-effect>
										{t("dredge.effect", {
											now: mgPerLitre(locale, worst.now),
											after: mgPerLitre(locale, worst.after),
											grade: t(`inspector.riverGrades.${worst.grade}`),
										})}
									</span>
									<details data-dredge-reaches mix={css({ fontSize: "0.8125rem" })}>
										<summary>{t("dredge.byStretch")}</summary>
										<ul
											mix={css({
												margin: "0.25rem 0 0",
												paddingInlineStart: "1.1rem",
												fontVariantNumeric: "tabular-nums",
											})}
										>
											{improved.map((reach) => (
												<li key={reach.reach}>
													{t("dredge.reach", {
														reach: reach.reach + 1,
														now: mgPerLitre(locale, reach.now),
														after: mgPerLitre(locale, reach.after),
														grade: t(`inspector.riverGrades.${reach.grade}`),
													})}
												</li>
											))}
										</ul>
									</details>
								</>
							);
						})}
						{outlook.refouls === null ? null : (
							<strong data-dredge-refouls mix={css({ color: "#ffb35c", fontSize: "0.8125rem" })}>
								{refoulLine(locale, outlook.refouls)}
							</strong>
						)}
					</>
				)}
				<div mix={css({ display: "flex", gap: "0.375rem" })}>
					{outlook === null ? null : (
						<GameButton name="choice" value="build" cost={locale.money(outlook.cost)}>
							{t("dredge.order")}
						</GameButton>
					)}
					<Button type="submit" size="sm" variant="ghost" name="choice" value="cancel">
						{t("dredge.cancel")}
					</Button>
				</div>
			</form>
		);
	};
}
