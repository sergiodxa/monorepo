/**
 * Elections that renew a chamber's seats a class at a time: each bloc's vote share follows the
 * executive's approval, seats go by D'Hondt, and every chamber keeps its next date, a projection
 * at today's approval and its last result, so the player sees an election coming and why it moved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bloc, Chamber } from "./legislature";
import type { World } from "./world";

import { MONTH, YEAR } from "./calendar";
import { UNJUDGED_APPROVAL } from "./legislature";

/** The seats renewed at one election, by bloc, and the minute their term ends. */
export interface SeatClass {
	endsAt: number;
	seats: Record<string, number>;
}

/** One bloc in an election: its share of the vote, the seats it won and lost, and its new total. */
export interface BlocResult {
	bloc: string;
	share: number;
	won: number;
	lost: number;
	seats: number;
}

/** An election, held or projected: the approval it read and the seats it renewed. */
export interface ElectionResult {
	at: number;
	approval: number;
	renewed: number;
	blocs: BlocResult[];
}

/** A chamber's electoral calendar and record. */
export interface Elections {
	everyMonths: number;
	nextAt: number;
	/** The seat classes in renewal order: the first ends at `nextAt`. */
	classes: SeatClass[];
	/** How the opposition blocs split the vote the executive's bloc does not take. */
	voteWeights: Record<string, number>;
	/** The next election as it would go at the executive's approval today. */
	projection: ElectionResult;
	last: ElectionResult | null;
}

/** A scenario's elections: held in `month` (1–12) every `everyYears`, in step with `firstYear`. */
export interface ScenarioElections {
	month: number;
	everyYears: number;
	firstYear: number;
	/** Each class's seats by bloc, in renewal order from the first election. */
	classes: Record<string, number>[];
	voteWeights: Record<string, number>;
}

/** A chamber as a scenario founds it. */
export interface ScenarioChamber extends Omit<Chamber, "elections"> {
	elections?: ScenarioElections;
}

/** The share of the vote every bloc keeps whatever the executive's approval: its core voters. */
export const CORE_VOTE_SHARE = 0.1;

/**
 * Each bloc's share of the vote: the executive's bloc takes its approval, held between every
 * bloc's core vote, and the opposition splits the rest above their core votes by their weights.
 */
export function voteShares(
	chamber: Chamber,
	weights: Record<string, number>,
	approval: number,
): Map<string, number> {
	let others = chamber.blocs.filter((bloc) => bloc.id !== chamber.executive);
	let executive = Math.min(
		Math.max(approval, CORE_VOTE_SHARE),
		1 - CORE_VOTE_SHARE * others.length,
	);
	let spare = 1 - executive - CORE_VOTE_SHARE * others.length;
	let total = others.reduce((sum, bloc) => sum + (weights[bloc.id] ?? 0), 0);
	let shares = new Map<string, number>();
	for (let bloc of chamber.blocs) {
		if (bloc.id === chamber.executive) {
			shares.set(bloc.id, executive);
			continue;
		}
		let weight = total === 0 ? 1 / others.length : (weights[bloc.id] ?? 0) / total;
		shares.set(bloc.id, CORE_VOTE_SHARE + spare * weight);
	}
	return shares;
}

/**
 * D'Hondt: each seat goes to the bloc with the highest share divided by one more than the seats
 * it already won; a tie goes to the larger share, then to the bloc listed first.
 */
export function dhondt(
	shares: ReadonlyArray<[string, number]>,
	seats: number,
): Map<string, number> {
	let won = new Map(shares.map(([bloc]) => [bloc, 0]));
	for (let seat = 0; seat < seats; seat++) {
		let best: [string, number] | undefined;
		let bestQuotient = -1;
		for (let [bloc, share] of shares) {
			let quotient = share / ((won.get(bloc) ?? 0) + 1);
			if (quotient > bestQuotient || (quotient === bestQuotient && share > (best?.[1] ?? 0))) {
				best = [bloc, share];
				bestQuotient = quotient;
			}
		}
		if (best !== undefined) won.set(best[0], (won.get(best[0]) ?? 0) + 1);
	}
	return won;
}

/** The next election of `chamber` at `approval`: the class it renews, won and lost by bloc. */
export function projectElection(
	chamber: Chamber,
	elections: Omit<Elections, "projection" | "last">,
	approval: number,
): ElectionResult {
	let renewing = elections.classes[0]?.seats ?? {};
	let renewed = Object.values(renewing).reduce((sum, seats) => sum + seats, 0);
	let shares = voteShares(chamber, elections.voteWeights, approval);
	let won = dhondt([...shares], renewed);
	return {
		at: elections.nextAt,
		approval,
		renewed,
		blocs: chamber.blocs.map((bloc: Bloc) => {
			let lost = renewing[bloc.id] ?? 0;
			let gained = won.get(bloc.id) ?? 0;
			return {
				bloc: bloc.id,
				share: shares.get(bloc.id) ?? 0,
				won: gained,
				lost,
				seats: bloc.seats - lost + gained,
			};
		}),
	};
}

/**
 * The chamber a scenario founds at minute `now` of a game that started in `startYear`: its
 * first election is the next one after `now` on the scenario's calendar, and each bloc holds
 * the seats its classes give it.
 */
export function foundChamber(seed: ScenarioChamber, startYear: number, now: number): Chamber {
	let { elections: calendar, ...rest } = structuredClone(seed);
	if (calendar === undefined) return rest;
	let period = calendar.everyYears * YEAR;
	let base = (calendar.firstYear - startYear) * YEAR + (calendar.month - 1) * MONTH;
	let nextAt = base + (Math.floor((now - base) / period) + 1) * period;
	let classes = calendar.classes.map((seats, index) => ({
		endsAt: nextAt + index * period,
		seats,
	}));
	let blocs = rest.blocs.map((bloc) => ({
		...bloc,
		seats: classes.reduce((sum, seatClass) => sum + (seatClass.seats[bloc.id] ?? 0), 0),
	}));
	let chamber: Chamber = { ...rest, blocs };
	let schedule = {
		everyMonths: calendar.everyYears * 12,
		nextAt,
		classes,
		voteWeights: calendar.voteWeights,
	};
	return {
		...chamber,
		elections: {
			...schedule,
			projection: projectElection(chamber, schedule, UNJUDGED_APPROVAL),
			last: null,
		},
	};
}

/**
 * Brings every chamber's projection to the executive's approval this week, and holds each
 * election that is due: the renewed class takes the projected seats for a full term, and the
 * result stays on record until the next one.
 */
export function holdElections(world: World): void {
	for (let chamber of Object.values(world.data.chambers)) {
		let elections = chamber.elections;
		if (elections === undefined) continue;
		let approval =
			world.data.opinion.governments[chamber.government]?.approval ?? UNJUDGED_APPROVAL;
		if (world.data.time >= elections.nextAt) {
			let result = projectElection(chamber, elections, approval);
			let seats = Object.fromEntries(result.blocs.map((bloc) => [bloc.bloc, bloc.won]));
			let term = elections.classes.length * elections.everyMonths * MONTH;
			elections.classes = [
				...elections.classes.slice(1),
				{ endsAt: elections.nextAt + term, seats },
			];
			chamber.blocs = chamber.blocs.map((bloc) => ({
				...bloc,
				seats: result.blocs.find((entry) => entry.bloc === bloc.id)?.seats ?? bloc.seats,
			}));
			elections.last = result;
			elections.nextAt += elections.everyMonths * MONTH;
		}
		elections.projection = projectElection(chamber, elections, approval);
		world.changes.push({ type: "chamber", chamber: structuredClone(chamber) });
	}
}
