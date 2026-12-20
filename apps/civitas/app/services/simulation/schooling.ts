/**
 * School content and the yearly arithmetic of a grade: stages and tracks, score bands cut at
 * the policy's thresholds, learning that follows the instruction students received, and the
 * progression rules that promote, recover, repeat or drop out whole students.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import { splitByProfile, stochasticRound } from "./demography";

/** A stage of schooling: the age students enter it, its grades and what passing it awards. */
export interface EducationStage {
	id: string;
	name: string;
	entryAge: number;
	grades: number;
	/** The qualification its final grade awards, or null for a stage that awards none. */
	awards: string | null;
	/** Whether students choose a track in it, each awarding its own qualification. */
	tracked: boolean;
}

/** A specialisation of a tracked stage: what it awards and what a campus needs to offer it. */
export interface Track {
	id: string;
	name: string;
	stage: string;
	awards: string;
	/** Rooms a campus needs per class of the track, beyond a classroom. */
	needs: Readonly<Partial<Record<"laboratory" | "computerLab" | "workshop", number>>>;
	/** The qualification of the teachers who teach it. */
	teacher: string;
}

/** How a grade's students move on at the end of the academic year. */
export interface ProgressionPolicy {
	/**
	 * `strict`: each required subject passes on its own; `compensatory`: the average decides;
	 * `automatic`: everyone moves on.
	 */
	rule: "strict" | "compensatory" | "automatic";
	/** The score that passes, on the 1–100 scale. */
	pass: number;
	/**
	 * Points a student's subject average stands above their weakest subject. A band records the
	 * weakest subject, so the compensatory rule adds this before comparing with the pass.
	 */
	subjectSpread: number;
	/** Share of students below the pass that remediation brings up to it. */
	remediationRecovery: number;
	/** Share of students past compulsory age who leave school rather than repeat. */
	dropout: number;
}

/** A grade's year end, by score band: students who move on, repeat or leave school. */
export interface GradeOutcome {
	promoted: number[];
	repeating: number[];
	droppedOut: number[];
}

/** A scholarship tier and the score its students reach. */
export interface ScholarshipTier {
	id: string;
	minScore: number;
}

/**
 * The stages of the default curriculum, compulsory from 6 to the age of majority at 18:
 * six primary grades, three lower-secondary and three upper-secondary with tracks.
 */
export const EDUCATION_STAGES: ReadonlyArray<EducationStage> = [
	{ id: "primary", name: "Primary", entryAge: 6, grades: 6, awards: "primary", tracked: false },
	{
		id: "lower-secondary",
		name: "Lower secondary",
		entryAge: 12,
		grades: 3,
		awards: null,
		tracked: false,
	},
	{
		id: "upper-secondary",
		name: "Upper secondary",
		entryAge: 15,
		grades: 3,
		awards: "secondary",
		tracked: true,
	},
];

/**
 * Upper-secondary tracks. Which are publicly funded is a policy; the catalog only says what
 * each teaches, awards and needs.
 */
export const TRACKS: Readonly<Record<string, Track>> = {
	general: track("general", "General", "secondary", {}),
	computing: track("computing", "Computing", "secondary-computing", { computerLab: 1 }),
	electrical: track("electrical", "Electrical systems", "secondary-electrical", { workshop: 1 }),
	mechanical: track("mechanical", "Mechanical technology", "secondary-mechanical", {
		workshop: 1,
	}),
	construction: track("construction", "Construction", "secondary-construction", { workshop: 1 }),
	sciences: track("sciences", "Mathematics and physical sciences", "secondary-sciences", {
		laboratory: 1,
	}),
	biology: track("biology", "Biology", "secondary-biology", { laboratory: 1 }),
	humanities: track("humanities", "Humanities", "secondary", {}),
};

/**
 * Mean national score of students who received the full curriculum: a little above the
 * default pass of 70, so most pass and a minority reach the scholarship band. Illustrative,
 * to be calibrated by experiments.
 */
export const SCORE_MEAN = 74;

/** Standard deviation of national scores, in points. */
export const SCORE_SPREAD = 12;

/** Points the mean moves per unit of instruction above or below the full curriculum. */
export const INSTRUCTION_POINTS = 20;

/**
 * Most instruction, as a multiple of the curriculum, that still raises scores: extra hours
 * beyond it add cost without learning, so strictness and long days alone guarantee nothing.
 */
export const INSTRUCTION_CAP = 1.2;

/** Share of last year's band distribution a grade carries into this year's. */
export const SCORE_PERSISTENCE = 0.6;

/**
 * Band edges on the 1–100 scale cut at `thresholds`: each band holds scores from its edge up
 * to the next, so every threshold in range is a band's lower edge. Duplicates and thresholds
 * outside 2–100 are dropped.
 */
export function scoreBands(thresholds: ReadonlyArray<number>): number[] {
	let cuts = [...new Set(thresholds)].filter((score) => score > 1 && score <= 100);
	return [1, ...cuts.sort((a, b) => a - b), 101];
}

/**
 * Expected share of students in each band after a year of `instruction`, the instruction they
 * received over what the curriculum asks (teacher time, qualified teachers, attendance). Scores
 * follow a normal curve whose mean moves with instruction up to `INSTRUCTION_CAP`.
 */
export function bandShares(edges: ReadonlyArray<number>, instruction: number): number[] {
	let mean = SCORE_MEAN + INSTRUCTION_POINTS * (Math.min(instruction, INSTRUCTION_CAP) - 1);
	let below = (score: number) => normalCdf((score - 0.5 - mean) / SCORE_SPREAD);
	let bands = edges.length - 1;
	return Array.from({ length: bands }, (_, band) => {
		let low = band === 0 ? 0 : below(edges[band] ?? 1);
		let high = band === bands - 1 ? 1 : below(edges[band + 1] ?? 101);
		return high - low;
	});
}

/**
 * A grade's students by band after a year of learning: last year's distribution carried by
 * `SCORE_PERSISTENCE`, the rest following the instruction received, split into whole students
 * so the grade keeps every one.
 */
export function learn(
	counts: ReadonlyArray<number>,
	edges: ReadonlyArray<number>,
	instruction: number,
): number[] {
	let total = counts.reduce((sum, count) => sum + count, 0);
	let target = bandShares(edges, instruction);
	let weights = counts.map(
		(count, band) =>
			SCORE_PERSISTENCE * count + (1 - SCORE_PERSISTENCE) * total * (target[band] ?? 0),
	);
	return splitByProfile(total, weights);
}

/** Share of students in bands at or above `pass`, 0 for an empty grade. */
export function passingShare(
	counts: ReadonlyArray<number>,
	edges: ReadonlyArray<number>,
	pass: number,
): number {
	let total = counts.reduce((sum, count) => sum + count, 0);
	if (total === 0) return 0;
	let passing = counts.reduce(
		(sum, count, band) => sum + ((edges[band] ?? 0) >= pass ? count : 0),
		0,
	);
	return passing / total;
}

/**
 * The end of the academic year for one grade. Under `strict` a band passes when its lower
 * edge reaches the pass; under `compensatory` when its midpoint plus the subject spread does;
 * under `automatic` always. Of those below, remediation recovers a share, and the rest repeat
 * or, past compulsory age, partly leave school. Whole students drawn from `random`.
 */
export function progressGrade(
	counts: ReadonlyArray<number>,
	edges: ReadonlyArray<number>,
	policy: ProgressionPolicy,
	compulsory: boolean,
	random: Random,
): GradeOutcome {
	let outcome: GradeOutcome = { promoted: [], repeating: [], droppedOut: [] };
	for (let [band, count] of counts.entries()) {
		let low = edges[band] ?? 1;
		let high = (edges[band + 1] ?? 101) - 1;
		let passes =
			policy.rule === "automatic" ||
			(policy.rule === "strict" && low >= policy.pass) ||
			(policy.rule === "compensatory" && (low + high) / 2 + policy.subjectSpread >= policy.pass);
		if (passes) {
			outcome.promoted.push(count);
			outcome.repeating.push(0);
			outcome.droppedOut.push(0);
			continue;
		}
		let recovered = Math.min(count, stochasticRound(count * policy.remediationRecovery, random));
		let failing = count - recovered;
		let leaving = compulsory
			? 0
			: Math.min(failing, stochasticRound(failing * policy.dropout, random));
		outcome.promoted.push(recovered);
		outcome.repeating.push(failing - leaving);
		outcome.droppedOut.push(leaving);
	}
	return outcome;
}

/**
 * Students who earn each scholarship tier, by the highest tier whose minimum their band's
 * lower edge reaches. Eligibility is a status; whether a scholar moves school is decided by
 * seats and access.
 */
export function scholarsByTier(
	counts: ReadonlyArray<number>,
	edges: ReadonlyArray<number>,
	tiers: ReadonlyArray<ScholarshipTier>,
): Record<string, number> {
	let ordered = [...tiers].sort((a, b) => b.minScore - a.minScore);
	let scholars: Record<string, number> = {};
	for (let [band, count] of counts.entries()) {
		let tier = ordered.find((candidate) => (edges[band] ?? 0) >= candidate.minScore);
		if (tier === undefined || count === 0) continue;
		scholars[tier.id] = (scholars[tier.id] ?? 0) + count;
	}
	return scholars;
}

/** An upper-secondary track taught by general teachers. */
function track(id: string, name: string, awards: string, needs: Track["needs"]): Track {
	return { id, name, stage: "upper-secondary", awards, needs, teacher: "teacher" };
}

/**
 * The standard normal cumulative distribution, by the Abramowitz–Stegun approximation of the
 * error function (error below 1.5e-7), computed the same way on every runtime.
 */
function normalCdf(z: number): number {
	let x = Math.abs(z) / Math.SQRT2;
	let t = 1 / (1 + 0.3275911 * x);
	let poly =
		t *
		(0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
	let erf = 1 - poly * Math.exp(-x * x);
	return z >= 0 ? (1 + erf) / 2 : (1 - erf) / 2;
}
