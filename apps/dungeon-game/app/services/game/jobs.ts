/**
 * The Guild's jobs: what the board offers each day, and what the character has taken from it. The seed
 * and the day decide the board, so it is the same however often the character looks at it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";
import type { Result } from "@sdxc/result";

import { createRandom } from "@sdxc/random";
import { failure, success } from "@sdxc/result";

import type { Trade } from "./trade";
import type { FoeSpecies, Job, JobGoal, JobLog, Progress } from "./types";

import { BOARD, CRYSTAL_PRICE, JOB_GOALS, JOB_PAY, REPUTATION } from "./balance";
import { askFor } from "./bestiary/state";
import { speciesOn } from "./foes/parties";
import { moveReputation } from "./reputation";
import { TradeError } from "./trade";
import { stratumOf } from "./world/strata";

/** The jobs of a new playthrough: none taken and none closed. */
export function noJobs(): JobLog {
	return { taken: null, closed: [] };
}

/** The coins a trip to a floor brings home. */
function tripWorth(floor: number): number {
	return JOB_PAY.firstFloor * floor ** JOB_PAY.growth;
}

/** The coins of a job for a floor, in round numbers. */
function payFor(floor: number): number {
	return Math.round((tripWorth(floor) * JOB_PAY.share) / JOB_PAY.step) * JOB_PAY.step;
}

/** A hunt of one of some species, longer for a character who goes deeper. */
function huntOf(species: ReadonlyArray<FoeSpecies>, level: number, random: SeededRandom): JobGoal {
	let prey = random.pick(species);
	let more = Math.floor(level / JOB_GOALS.moreEvery);
	return { kind: "hunt", species: prey, count: (JOB_GOALS.hunt[prey] ?? JOB_GOALS.others) + more };
}

/** The crystals a character who reaches a floor can bring out in a trip. */
function crystalsOf(level: number): JobGoal {
	let count = Math.round((tripWorth(level) * JOB_GOALS.crystals) / CRYSTAL_PRICE);
	return { kind: "crystals", count };
}

/** Whether a job is the day's basic one, which anybody can do. */
function isBasic({ id }: Job): boolean {
	return id.endsWith("-0");
}

/** The whole board of a day, the basic job first and then two of different kinds. */
function boardOf(seed: number, { day, deepest, jobs, world }: Progress): Job[] {
	let speciesAt = (floor: number) => speciesOn(stratumOf(seed, floor, world), floor);
	let random = createRandom(seed).derive(`jobs-${day}`);
	let depth = jobs.depth ?? deepest;
	let level = Math.max(1, depth);
	let easy = Math.min(BOARD.basicLevel, level);
	let kinds: JobGoal["kind"][] = ["hunt", "crystals", "depth"];
	kinds.splice(random.int(0, kinds.length - 1), 1);
	let goals = [
		random.bool(0.5) ? huntOf(speciesAt(1), easy, random) : crystalsOf(easy),
		...kinds.map((kind): JobGoal => {
			if (kind === "hunt") return huntOf(speciesAt(level), level, random);
			if (kind === "crystals") return crystalsOf(level);
			return { kind, floor: Math.max(2, depth + random.int(0, 1)) };
		}),
	];
	return goals.map((goal, place) => {
		let floor = place === 0 ? easy : level;
		return {
			id: `${day}-${place}`,
			goal,
			pay: payFor(goal.kind === "depth" ? goal.floor : floor),
			due: day + (place === 0 ? BOARD.days.from : random.int(BOARD.days.from, BOARD.days.to)),
		};
	});
}

/** The basic job of the day, which the first floors are enough for. */
export function basicJob(seed: number, progress: Progress): Job {
	return boardOf(seed, progress)[0]!;
}

/** What the board still offers today. */
export function jobsToday(seed: number, progress: Progress): Job[] {
	return boardOf(seed, progress).filter(({ id }) => !progress.jobs.closed.includes(id));
}

/**
 * Takes a job off the board. Fails with `busy` while another one is taken, and with `nothing` for one
 * the board no longer offers. No coins change hands.
 */
export function takeJob(progress: Progress, job: Job): Result<number, TradeError> {
	let { jobs } = progress;
	if (jobs.taken !== null) return failure(new TradeError("busy"));
	if (jobs.closed.includes(job.id)) return failure(new TradeError("nothing"));
	progress.jobs = { ...jobs, taken: { ...job, done: 0 }, closed: [...jobs.closed, job.id] };
	if (job.goal.kind === "hunt") askFor(progress.bestiary, job.goal.species);
	return success(0);
}

/**
 * Hands the job in for its coins, which the town thinks well of. Fails with `nothing` without a job and
 * `unfinished` before it is done.
 */
export function handIn(progress: Progress): Trade {
	let { taken } = progress.jobs;
	if (taken === null) return failure(new TradeError("nothing"));
	if (!isDone(taken)) return failure(new TradeError("unfinished"));
	progress.jobs = { ...progress.jobs, taken: null };
	progress.coins += taken.pay;
	moveReputation(progress, isBasic(taken) ? REPUTATION.basic : REPUTATION.job);
	return success(taken.pay);
}

/** Gives the job up, which the town minds less than a missed one. Fails with `nothing` without a job. */
export function giveUp(progress: Progress): Trade {
	if (progress.jobs.taken === null) return failure(new TradeError("nothing"));
	progress.jobs = { ...progress.jobs, taken: null };
	moveReputation(progress, REPUTATION.givenUp);
	return success(0);
}

/** What `done` has to reach: the foes, the crystals, or the floor. */
export function goalCount(goal: JobGoal): number {
	return goal.kind === "depth" ? goal.floor : goal.count;
}

/** Whether a job is ready to hand in; no job never is. */
export function isDone(taken: JobLog["taken"]): boolean {
	return taken !== null && taken.done >= goalCount(taken.goal);
}

/** Something a job may be waiting for: a foe that fell, crystals brought out alive, or a floor reached. */
export type Deed =
	| { kind: "hunt"; species: FoeSpecies }
	| { kind: "crystals"; count: number }
	| { kind: "depth"; floor: number };

/** Notes a deed on the job taken, and answers whether the job became ready with it. */
export function noteDeed({ jobs }: Progress, deed: Deed): boolean {
	let { taken } = jobs;
	if (taken === null || isDone(taken)) return false;
	let { goal } = taken;
	if (goal.kind === "hunt" && deed.kind === "hunt" && goal.species === deed.species) taken.done++;
	if (goal.kind === "crystals" && deed.kind === "crystals") taken.done += deed.count;
	if (goal.kind === "depth" && deed.kind === "depth") {
		taken.done = Math.max(taken.done, deed.floor);
	}
	taken.done = Math.min(taken.done, goalCount(goal));
	return isDone(taken);
}

/**
 * Opens a new day's board, fitted to the deepest floor reached so far, and answers whether the job
 * taken was missed: its last day passed, done or not, without handing it in.
 */
export function turnBoard(progress: Progress): boolean {
	let { taken } = progress.jobs;
	let isMissed = taken !== null && taken.due < progress.day;
	progress.jobs = { taken: isMissed ? null : taken, closed: [], depth: progress.deepest };
	if (isMissed) moveReputation(progress, REPUTATION.missed);
	return isMissed;
}
