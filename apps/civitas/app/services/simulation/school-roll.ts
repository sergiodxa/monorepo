/**
 * The city's pupils grade by grade, each grade held as counts by exam-score band. Each
 * academic year they learn by the instruction they get, sit their exams, and move on, repeat
 * or leave under the progression rule; a stage's last grade awards its qualification.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

import type { ProgressionPolicy, ScholarshipTier } from "./schooling";
import type { ExamResults, SchoolGrade } from "./types";

import { splitByProfile } from "./demography";
import {
	EDUCATION_STAGES,
	TRACKS,
	bandShares,
	learn,
	progressGrade,
	scholarsByTier,
	scoreBands,
} from "./schooling";

/** The score bands every grade is held in: every ten points from 40, and excellence from 95. */
export const SCORE_EDGES: ReadonlyArray<number> = scoreBands([40, 50, 60, 70, 80, 90, 95]);

/** The score at which a graduate earns honours. */
export const HONOURS_SCORE = 90;

/** The age until which school is compulsory: younger pupils repeat rather than leave. */
export const COMPULSORY_AGE = 18;

/**
 * How pupils entering upper secondary choose a track. Illustrative, to be calibrated by
 * experiments; every track is offered while campuses have no rooms to limit them.
 */
export const TRACK_CHOICE: Readonly<Record<string, number>> = {
	general: 0.4,
	humanities: 0.15,
	computing: 0.1,
	electrical: 0.06,
	mechanical: 0.06,
	construction: 0.06,
	sciences: 0.09,
	biology: 0.08,
};

/** Progression with no policy in force: the average decides, with some remediation. */
export const DEFAULT_PROGRESSION: ProgressionPolicy = {
	rule: "compensatory",
	pass: 70,
	subjectSpread: 8,
	remediationRecovery: 0.3,
	dropout: 0.25,
};

/** A year with no exams sat. */
export function noExams(): ExamResults {
	return {
		sitting: 0,
		promoted: 0,
		repeating: 0,
		droppedOut: 0,
		graduates: {},
		honours: 0,
		scholars: {},
	};
}

/**
 * A roll for a city whose schools start full: `pupilsAged(age)` pupils in each grade, with
 * scores as a year of `instruction` leaves them, and upper secondary split by track choice.
 */
export function seedRoll(pupilsAged: (age: number) => number, instruction: number): SchoolGrade[] {
	let shares = bandShares(SCORE_EDGES, instruction);
	let roll: SchoolGrade[] = [];
	for (let stage of EDUCATION_STAGES) {
		for (let grade = 1; grade <= stage.grades; grade++) {
			let size = pupilsAged(stage.entryAge + grade - 1);
			for (let [track, count] of tracksOf(stage.tracked, size)) {
				let bands = splitByProfile(count, shares);
				if (count > 0) roll.push({ stage: stage.id, grade, track, bands });
			}
		}
	}
	return roll;
}

/**
 * The end of an academic year: every grade learns by `instruction`, sits its exams and
 * progresses under `policy`, `intake` new pupils start primary, and each stage's final grade
 * graduates with its qualification, a track's own in a tracked stage.
 */
export function yearEnd(
	roll: ReadonlyArray<SchoolGrade>,
	intake: number,
	instruction: number,
	policy: ProgressionPolicy,
	random: Random,
	tiers: ReadonlyArray<ScholarshipTier> = [],
): { roll: SchoolGrade[]; results: ExamResults } {
	let next = new Map<string, SchoolGrade>();
	let add = (stage: string, grade: number, track: string | null, bands: ReadonlyArray<number>) => {
		let key = `${stage}/${grade}/${track ?? ""}`;
		let entry = next.get(key) ?? { stage, grade, track, bands: SCORE_EDGES.slice(1).map(() => 0) };
		entry.bands = entry.bands.map((count, band) => count + (bands[band] ?? 0));
		next.set(key, entry);
	};
	let results = noExams();
	for (let current of roll) {
		let index = EDUCATION_STAGES.findIndex((stage) => stage.id === current.stage);
		let stage = EDUCATION_STAGES[index];
		if (stage === undefined) continue;
		let learned = learn(inCurrentBands(current.bands), SCORE_EDGES, instruction);
		for (let [tier, count] of Object.entries(scholarsByTier(learned, SCORE_EDGES, tiers))) {
			results.scholars ??= {};
			results.scholars[tier] = (results.scholars[tier] ?? 0) + count;
		}
		let compulsory = stage.entryAge + current.grade < COMPULSORY_AGE;
		let outcome = progressGrade(learned, SCORE_EDGES, policy, compulsory, random);
		let promoted = sum(outcome.promoted);
		results.sitting += sum(learned);
		results.promoted += promoted;
		results.repeating += sum(outcome.repeating);
		results.droppedOut += sum(outcome.droppedOut);
		add(current.stage, current.grade, current.track, outcome.repeating);
		if (current.grade < stage.grades) {
			add(current.stage, current.grade + 1, current.track, outcome.promoted);
			continue;
		}
		let awards = current.track === null ? stage.awards : (TRACKS[current.track]?.awards ?? null);
		if (awards !== null && promoted > 0) {
			results.graduates[awards] = (results.graduates[awards] ?? 0) + promoted;
			results.honours += outcome.promoted.reduce(
				(total, count, band) => total + ((SCORE_EDGES[band] ?? 0) >= HONOURS_SCORE ? count : 0),
				0,
			);
		}
		let following = EDUCATION_STAGES[index + 1];
		if (following === undefined) continue;
		for (let [band, count] of outcome.promoted.entries()) {
			for (let [track, part] of tracksOf(following.tracked, count)) {
				add(following.id, 1, track, bandOnly(band, part));
			}
		}
	}
	let first = EDUCATION_STAGES[0];
	if (first !== undefined && intake > 0) {
		add(first.id, 1, null, splitByProfile(intake, bandShares(SCORE_EDGES, instruction)));
	}
	return { roll: ordered([...next.values()]), results };
}

/**
 * A grade's counts in the current bands. A roll saved before excellence had its own band holds
 * one band fewer; its top band splits along the score curve at the full curriculum.
 */
function inCurrentBands(bands: ReadonlyArray<number>): number[] {
	let current = SCORE_EDGES.length - 1;
	if (bands.length !== current - 1) return [...bands];
	let shares = bandShares(SCORE_EDGES, 1);
	let top = bands[bands.length - 1] ?? 0;
	let split = splitByProfile(top, [shares[current - 2] ?? 0, shares[current - 1] ?? 0]);
	return [...bands.slice(0, -1), ...split];
}

/** Pupils on a roll. */
export function rollSize(roll: ReadonlyArray<SchoolGrade>): number {
	return roll.reduce((total, grade) => total + sum(grade.bands), 0);
}

/** `count` pupils split across tracks by choice in a tracked stage, or kept whole in one without. */
function tracksOf(tracked: boolean, count: number): Array<[string | null, number]> {
	if (!tracked) return [[null, count]];
	let ids = Object.keys(TRACK_CHOICE);
	let parts = splitByProfile(
		count,
		ids.map((id) => TRACK_CHOICE[id] ?? 0),
	);
	return ids.map((id, index) => [id, parts[index] ?? 0]);
}

/** Score bands holding `count` pupils in `band` alone. */
function bandOnly(band: number, count: number): number[] {
	return SCORE_EDGES.slice(1).map((_, index) => (index === band ? count : 0));
}

/** Grades in curriculum order, then by grade and track, with empty grades dropped. */
function ordered(grades: SchoolGrade[]): SchoolGrade[] {
	let stageOrder = (id: string) => EDUCATION_STAGES.findIndex((stage) => stage.id === id);
	let trackOrder = (id: string | null) =>
		id === null ? -1 : Object.keys(TRACK_CHOICE).indexOf(id);
	return grades
		.filter((grade) => sum(grade.bands) > 0)
		.sort(
			(a, b) =>
				stageOrder(a.stage) - stageOrder(b.stage) ||
				a.grade - b.grade ||
				trackOrder(a.track) - trackOrder(b.track),
		);
}

/** The total of a list of counts. */
function sum(counts: ReadonlyArray<number>): number {
	return counts.reduce((total, count) => total + count, 0);
}
