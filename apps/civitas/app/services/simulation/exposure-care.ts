/**
 * The care long exposure to dirty air and noise adds: each home's residents breathe and hear
 * their footprint's cell, WHO exposure–response figures turn what lies above the regional
 * background into extra care need, and the burden follows exposure over years, by source.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CareKind } from "./care-kinds";
import type { SourceKind } from "./pollution";
import type { World } from "./world";

import { noKinds } from "./care-kinds";
import { decibels } from "./environment";
import { cellOf, NOX_BACKGROUND, PM25_BACKGROUND, pollutionOf, SOURCE_KINDS } from "./pollution";

/**
 * Extra cardiorespiratory care per 10 µg/m³ of PM2.5 above the background, from the 8% higher
 * risk per 10 µg/m³ of long-term exposure in WHO's 2021 air quality guidelines.
 */
export const PM25_RISK_PER_10 = 0.08;

/**
 * Extra care per 10 µg/m³ of NOx above the background: WHO 2021's 2% per 10 µg/m³ of NO₂, with
 * half of NOx near its sources counted as NO₂.
 */
export const NOX_RISK_PER_10 = 0.01;

/** dB(A) of road noise above which heart disease rises, from WHO's 2018 noise guidelines. */
export const NOISE_THRESHOLD_DB = 53;

/** Extra heart care per 10 dB above `NOISE_THRESHOLD_DB`, WHO 2018's 8% per 10 dB. */
export const NOISE_RISK_PER_10 = 0.08;

/** The most extra care exposure adds, a city's worst air and noise together. */
export const MAX_EXPOSURE_BURDEN = 0.5;

/**
 * Months over which the burden closes about two thirds of a change in exposure; long exposure
 * builds illness over years, and cleaner air takes as long to show.
 */
export const BURDEN_MONTHS = 24;

/**
 * How strongly each kind of care follows the burden: emergencies, beds and intensive care take
 * the cardiorespiratory cases whole, visits and tests half, and operations none.
 */
export const EXPOSURE_SENSITIVITY: Readonly<Record<CareKind, number>> = {
	primary: 0.5,
	emergency: 1,
	diagnostics: 0.5,
	inpatient: 1,
	surgery: 0,
	intensive: 1,
};

/** The extra share of care exposure adds today, and the part of it each kind of source causes. */
export interface ExposureBurden {
	/** Extra need as a share of cardiorespiratory care; kinds scale it by their sensitivity. */
	burden: number;
	/** The burden's parts by source, which add up to it. */
	bySource: Record<SourceKind, number>;
}

/** No burden from any source. */
export function noBurden(): ExposureBurden {
	return { burden: 0, bySource: { traffic: 0, industry: 0, other: 0 } };
}

/**
 * The burden today's air and noise would settle at: each home's excess risk weighted by its
 * residents, split among sources by their share of what lies above the background. Null in a
 * city nobody lives in.
 */
export function exposureTarget(world: World): ExposureBurden | null {
	let pollution = pollutionOf(world);
	let residents = 0;
	let total = noBurden();
	for (let building of world.buildings()) {
		if (building.residents <= 0) continue;
		let cell = cellOf({
			x: building.x + Math.floor(building.width / 2),
			y: building.y + Math.floor(building.height / 2),
		});
		let pm = { sum: PM25_BACKGROUND - pollution.trees.get(cell.x, cell.y), parts: noParts() };
		let nox = { sum: NOX_BACKGROUND, parts: noParts() };
		let sound = { sum: 0, parts: noParts() };
		for (let kind of SOURCE_KINDS) {
			let fields = pollution.sources[kind];
			pm.parts[kind] = fields.pm25.get(cell.x, cell.y);
			nox.parts[kind] = fields.nox.get(cell.x, cell.y);
			sound.parts[kind] = fields.noise.get(cell.x, cell.y);
			pm.sum += pm.parts[kind];
			nox.sum += nox.parts[kind];
			sound.sum += sound.parts[kind];
		}
		let risks = [
			{ risk: (PM25_RISK_PER_10 * Math.max(0, pm.sum - PM25_BACKGROUND)) / 10, parts: pm.parts },
			{ risk: (NOX_RISK_PER_10 * Math.max(0, nox.sum - NOX_BACKGROUND)) / 10, parts: nox.parts },
			{
				risk: (NOISE_RISK_PER_10 * Math.max(0, decibels(sound.sum) - NOISE_THRESHOLD_DB)) / 10,
				parts: sound.parts,
			},
		];
		residents += building.residents;
		for (let { risk, parts } of risks) {
			let whole = SOURCE_KINDS.reduce((sum, kind) => sum + parts[kind], 0);
			if (risk <= 0 || whole <= 0) continue;
			for (let kind of SOURCE_KINDS) {
				total.bySource[kind] += (risk * building.residents * parts[kind]) / whole;
			}
		}
	}
	if (residents === 0) return null;
	let sum = SOURCE_KINDS.reduce((acc, kind) => acc + total.bySource[kind], 0) / residents;
	let scale = sum > MAX_EXPOSURE_BURDEN ? MAX_EXPOSURE_BURDEN / sum : 1;
	let target = noBurden();
	for (let kind of SOURCE_KINDS) target.bySource[kind] = (total.bySource[kind] / residents) * scale;
	target.burden = Math.min(sum, MAX_EXPOSURE_BURDEN);
	return target;
}

/** Zero for each source kind. */
function noParts(): Record<SourceKind, number> {
	return { traffic: 0, industry: 0, other: 0 };
}

/**
 * A month's move of the burden towards `target`, a `BURDEN_MONTHS`th of the gap, so a new
 * factory raises care need over years and the burden eases as slowly once it closes.
 */
export function nextBurden(
	current: ExposureBurden | undefined,
	target: ExposureBurden,
): ExposureBurden {
	let from = current ?? noBurden();
	let step = (a: number, b: number) => a + (b - a) / BURDEN_MONTHS;
	let next = noBurden();
	for (let kind of SOURCE_KINDS)
		next.bySource[kind] = step(from.bySource[kind], target.bySource[kind]);
	next.burden = SOURCE_KINDS.reduce((sum, kind) => sum + next.bySource[kind], 0);
	return next;
}

/**
 * Extra care a resident living with an overflowing cesspit needs: diarrhoeal and skin illness
 * from sewage at the door, about a tenth more visits in the worst blocks.
 */
export const SEWAGE_RISK = 0.1;

/**
 * How strongly each kind of care follows sewage at the door: visits take it whole, emergencies
 * and tests half, beds a quarter for the young and old it dehydrates, operations none.
 */
export const SEWAGE_SENSITIVITY: Readonly<Record<CareKind, number>> = {
	primary: 1,
	emergency: 0.5,
	diagnostics: 0.5,
	inpatient: 0.25,
	surgery: 0,
	intensive: 0,
};

/**
 * Each kind's multiplier on its need for `overflowing` of `residents` living with an overflowing
 * cesspit: 1 in a city on sewers or with cesspits that soak away.
 */
export function sewageFactors(overflowing: number, residents: number): Record<CareKind, number> {
	let share = residents > 0 ? Math.min(1, overflowing / residents) : 0;
	let factors = noKinds();
	for (let kind of Object.keys(SEWAGE_SENSITIVITY) as CareKind[]) {
		factors[kind] = 1 + SEWAGE_RISK * share * SEWAGE_SENSITIVITY[kind];
	}
	return factors;
}

/**
 * Extra care a resident living on the bank of a foul river needs: illness from contact with its
 * water and what breeds in it, about three hundredths more visits, fading with distance and as
 * the water clears.
 */
export const RIVERSIDE_RISK = 0.03;

/**
 * Extra care a resident beside a foul river with no piped water needs, who drinks from it: twice
 * the sewage at the door, a fifth more visits, in place of the neighbours' `RIVERSIDE_RISK`.
 */
export const DRINKING_RISK = 0.2;

/**
 * Each kind's multiplier on its need for the river's extra `risk` among all residents, a share of
 * their visits, with the same sensitivities as sewage at the door: 1 by a clean river or none.
 */
export function riversideFactors(risk: number): Record<CareKind, number> {
	let share = Math.max(0, Math.min(DRINKING_RISK, risk));
	let factors = noKinds();
	for (let kind of Object.keys(SEWAGE_SENSITIVITY) as CareKind[]) {
		factors[kind] = 1 + share * SEWAGE_SENSITIVITY[kind];
	}
	return factors;
}

/** Each kind's multiplier on its need for `burden`: 1 with clean air and quiet streets. */
export function exposureFactors(burden: ExposureBurden | undefined): Record<CareKind, number> {
	let factors = noKinds();
	for (let kind of Object.keys(EXPOSURE_SENSITIVITY) as CareKind[]) {
		factors[kind] = 1 + (burden?.burden ?? 0) * EXPOSURE_SENSITIVITY[kind];
	}
	return factors;
}
