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
 * The roll with the pupils who arrived since the last exams placed in the grade for their age:
 * each grade gains what `pupilsAged` exceeds the pupils it already holds, with scores as a year
 * of `instruction` leaves them, so children who move in with their families sit the next exams.
 */
export function enrolArrivals(
	roll: ReadonlyArray<SchoolGrade>,
	pupilsAged: (age: number) => number,
	instruction: number,
): SchoolGrade[] {
	let held = new Map<number, number>();
	let merged = new Map<string, SchoolGrade>();
	for (let current of roll) {
		let stage = EDUCATION_STAGES.find((each) => each.id === current.stage);
		if (stage !== undefined) {
			let age = stage.entryAge + current.grade - 1;
			held.set(age, (held.get(age) ?? 0) + sum(current.bands));
		}
		let bands = inCurrentBands(current.bands);
		merged.set(`${current.stage}/${current.grade}/${current.track ?? ""}`, { ...current, bands });
	}
	let arriving = seedRoll(
		(age) => Math.max(0, pupilsAged(age) - (held.get(age) ?? 0)),
		instruction,
	);
	for (let grade of arriving) {
		let key = `${grade.stage}/${grade.grade}/${grade.track ?? ""}`;
		let entry = merged.get(key);
		merged.set(
			key,
			entry === undefined
				? grade
				: { ...entry, bands: entry.bands.map((count, band) => count + (grade.bands[band] ?? 0)) },
		);
	}
	return ordered([...merged.values()]);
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
	places?: Readonly<Record<RoomKind, number>>,
): { roll: SchoolGrade[]; results: ExamResults } {
	let next = new Map<string, SchoolGrade>();
	let add = (stage: string, grade: number, track: string | null, bands: ReadonlyArray<number>) => {
		let key = `${stage}/${grade}/${track ?? ""}`;
		let entry = next.get(key) ?? { stage, grade, track, bands: SCORE_EDGES.slice(1).map(() => 0) };
		entry.bands = entry.bands.map((count, band) => count + (bands[band] ?? 0));
		next.set(key, entry);
	};
	let results = noExams();
	let entering = new Map<string, number[]>();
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
		if (following.tracked) {
			let entry = entering.get(following.id) ?? SCORE_EDGES.slice(1).map(() => 0);
			entering.set(
				following.id,
				entry.map((count, band) => count + (outcome.promoted[band] ?? 0)),
			);
			continue;
		}
		add(following.id, 1, null, outcome.promoted);
	}
	for (let [stage, bands] of entering) {
		let occupied = roomsInUse([...next.values()].filter((grade) => grade.stage === stage));
		let { tracks, withoutRoom } = chooseTracks(sum(bands), occupied, places);
		results.withoutRoom = (results.withoutRoom ?? 0) + withoutRoom;
		let left = [...bands];
		for (let [track, count] of tracks) {
			let taken = count >= sum(left) ? left : splitByProfile(count, left);
			add(stage, 1, track, taken);
			left = left.map((remaining, band) => remaining - (taken[band] ?? 0));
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

/** The kinds of specialist room a track needs per class. */
export type RoomKind = "laboratory" | "computerLab" | "workshop";

/** Room places each upper-secondary track takes up in the grades already on `grades`. */
function roomsInUse(grades: ReadonlyArray<SchoolGrade>): Record<RoomKind, number> {
	let used: Record<RoomKind, number> = { laboratory: 0, computerLab: 0, workshop: 0 };
	for (let grade of grades) {
		let needs = grade.track === null ? {} : (TRACKS[grade.track]?.needs ?? {});
		for (let [kind, rooms] of Object.entries(needs) as Array<[RoomKind, number]>) {
			used[kind] += sum(grade.bands) * rooms;
		}
	}
	return used;
}

/**
 * How `count` pupils entering a tracked stage split across tracks: by choice while the rooms a
 * track needs have places left beyond `occupied`, in choice order, and into the general track
 * when they do not. Without `places` every track has room.
 */
function chooseTracks(
	count: number,
	occupied: Readonly<Record<RoomKind, number>>,
	places: Readonly<Record<RoomKind, number>> | undefined,
): { tracks: Array<[string, number]>; withoutRoom: number } {
	let free: Record<RoomKind, number> = {
		laboratory: Math.max(0, (places?.laboratory ?? Infinity) - occupied.laboratory),
		computerLab: Math.max(0, (places?.computerLab ?? Infinity) - occupied.computerLab),
		workshop: Math.max(0, (places?.workshop ?? Infinity) - occupied.workshop),
	};
	let chosen = tracksOf(true, count);
	let tracks: Array<[string, number]> = [];
	let withoutRoom = 0;
	for (let [track, wanted] of chosen) {
		if (track === null || track === GENERAL_TRACK) continue;
		let needs = Object.entries(TRACKS[track]?.needs ?? {}) as Array<[RoomKind, number]>;
		let fits = needs.reduce(
			(most, [kind, rooms]) => Math.min(most, Math.floor(free[kind] / rooms)),
			wanted,
		);
		for (let [kind, rooms] of needs) free[kind] -= fits * rooms;
		withoutRoom += wanted - fits;
		tracks.push([track, fits]);
	}
	let general = count - tracks.reduce((total, [, taken]) => total + taken, 0);
	return { tracks: [[GENERAL_TRACK, general], ...tracks], withoutRoom };
}

/** The track every campus offers, which pupils join when their chosen track has no room. */
const GENERAL_TRACK = "general";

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
