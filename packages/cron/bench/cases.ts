/**
 * Every case the cron benchmarks time against cron-parser, croner and cron-schedule: parsing
 * expressions, the next runs in UTC and across daylight saving changes, matching every minute
 * of a day, and the parse-then-next a scheduled job runs. `bun run bench --only cron`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, LibraryDefinition, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import { unwrap } from "@sdxc/result";
import { CronExpression, CronExpressionParser } from "cron-parser";
import { Cron as CronSchedule, parseCronExpression } from "cron-schedule";
import { Cron as Croner } from "croner";

import { Schedule } from "../src/index.js";

/**
 * Expressions every library reads the same way: steps, ranges, lists, names and macros. A
 * daily run inside a spring-forward gap is left out, since the libraries disagree there.
 */
const EXPRESSIONS = [
	"*/5 * * * *",
	"0 * * * *",
	"0 9 * * 1-5",
	"15,45 8-18 * * mon-fri",
	"0 0 1 * *",
	"0 0 1,15 * *",
	"0 12 13 * 5",
	"0 0 29 2 *",
	"*/10 9-17 * jan-jun 1,3,5",
	"30 1 * * *",
	"0 0 * * 0",
	"@daily",
];

/** The schedules the occurrence rows walk: an interval, weekdays, monthly and a day either-or. */
const WALKED = ["*/15 * * * *", "0 9 * * 1-5", "30 1 * * *", "0 0 1,15 * *", "0 12 13 * 5"];

/**
 * The schedules the matching row tests: the walked ones with a late-evening run in place of
 * the one inside the repeated hour, whose second pass cron-parser does not match.
 */
const MATCHED = ["*/15 * * * *", "0 9 * * 1-5", "45 23 * * *", "0 0 1,15 * *", "0 12 13 * 5"];

/** How many runs each walked schedule yields per walk. */
const RUNS = 20;

/** How many times the occurrence and matching rows go through every schedule in one call. */
const WALKS = 10;

/** How many times the parsing case parses every expression in one call. */
const PARSES = 100;

/** How many times the one-shot case parses and asks for the next run in one call. */
const ONE_SHOTS = 1000;

/** The zone the daylight saving rows evaluate in. */
const ZONE = "America/New_York";

/** A Saturday noon before the spring-forward night and one before the fall-back night. */
const DST_STARTS = [Date.UTC(2026, 2, 7, 17), Date.UTC(2026, 9, 31, 16)];

/** Where the UTC rows start walking. */
const UTC_START = Date.UTC(2026, 0, 1, 0, 0, 30);

/** The day whose minutes the matching row tests, the fall-back day in New York. */
const MATCH_DAY = Date.UTC(2026, 10, 1, 4);

/** One library: how it parses an expression in a zone and what it does with the result. */
interface Adapter {
	name: string;
	package?: string;
	parse(expression: string, timeZone: string): unknown;
	next(parsed: unknown, from: number, count: number): number[];
	match(parsed: unknown, instant: number): boolean;
}

/**
 * A schedule with the zone its queries name, since this package takes the zone per query where
 * the other libraries take it at parse time.
 */
class ZonedSchedule {
	constructor(
		readonly schedule: Schedule,
		readonly timeZone: string,
	) {}
}

/** This package, the reference every other column is checked against. */
const SDXC: Adapter = {
	name: "@sdxc/cron",
	parse: (expression, timeZone) => new ZonedSchedule(unwrap(Schedule.parse(expression)), timeZone),
	next(parsed, from, count) {
		let { schedule, timeZone } = parsed as ZonedSchedule;
		return schedule.next({ from: new Date(from), timeZone, count }).map((date) => date.getTime());
	},
	match(parsed, instant) {
		let { schedule, timeZone } = parsed as ZonedSchedule;
		return schedule.matches(new Date(instant), { timeZone });
	},
};

/** cron-parser, whose expressions walk from a current date held inside them, in their zone. */
const CRON_PARSER: Adapter = {
	name: "cron-parser",
	package: "cron-parser",
	parse: (expression, timeZone) => CronExpressionParser.parse(expression, { tz: timeZone }),
	next(parsed, from, count) {
		let expression = parsed as CronExpression;
		expression.reset(new Date(from));
		return expression.take(count).map((date) => date.getTime());
	},
	match: (parsed, instant) => (parsed as CronExpression).includesDate(new Date(instant)),
};

/** croner, with a paused job so constructing one schedules nothing. */
const CRONER: Adapter = {
	name: "croner",
	package: "croner",
	parse: (expression, timeZone) => new Croner(expression, { timezone: timeZone, paused: true }),
	next: (parsed, from, count) =>
		(parsed as Croner).nextRuns(count, new Date(from)).map((date) => date.getTime()),
	match: (parsed, instant) => (parsed as Croner).match(new Date(instant)),
};

/** cron-schedule, evaluating each expression in the zone passed at parse time. */
const CRON_SCHEDULE: Adapter = {
	name: "cron-schedule",
	package: "cron-schedule",
	parse: (expression, timeZone) => parseCronExpression(expression, { timezone: timeZone }),
	next: (parsed, from, count) =>
		(parsed as CronSchedule).getNextDates(count, new Date(from)).map((date) => date.getTime()),
	match: (parsed, instant) => (parsed as CronSchedule).matchDate(new Date(instant)),
};

/** Every library, this package first. */
const ADAPTERS = [SDXC, CRON_PARSER, CRONER, CRON_SCHEDULE];

/**
 * A parsed expression's first runs after a fixed instant, the neutral form `verify` compares
 * parse results in, whatever object each library returns.
 */
function runsOf(parsed: unknown): number[] | undefined {
	let adapter = ADAPTERS.find((candidate) => {
		if (candidate === SDXC) return parsed instanceof ZonedSchedule;
		if (candidate === CRON_PARSER) return parsed instanceof CronExpression;
		if (candidate === CRONER) return parsed instanceof Croner;
		return parsed instanceof CronSchedule;
	});
	return adapter?.next(parsed, UTC_START, 3);
}

/** Turns any case's output into numbers, booleans or nested lists of them. */
function neutral(output: unknown): unknown {
	if (Array.isArray(output)) return output.map(neutral);
	if (typeof output === "number" || typeof output === "boolean") return output;
	return runsOf(output);
}

/**
 * Builds a case whose every library runs `run` with its own adapter. Per-library state built
 * on the first call (parsed schedules) stays in the closure, so warmup pays for it.
 */
function caseFor(name: string, run: (adapter: Adapter) => (input: null) => unknown): BenchCase {
	let libraries: LibraryDefinition<null>[] = ADAPTERS.map((adapter) => {
		let library: LibraryDefinition<null> = { name: adapter.name, run: run(adapter) };
		if (adapter.package !== undefined) library.package = adapter.package;
		return library;
	});
	return defineCase({ name, input: () => null, libraries });
}

/** Parses every expression in UTC, `PARSES` times. */
const PARSE_CASE = caseFor(
	`parse ${EXPRESSIONS.length} expressions ×${PARSES}`,
	(adapter) => () => {
		let parsed: unknown[] = [];
		for (let pass = 0; pass < PARSES; pass++) {
			parsed = EXPRESSIONS.map((expression) => adapter.parse(expression, "UTC"));
		}
		return parsed;
	},
);

/** Builds a closure that parses some schedules in a zone on its first call. */
function parsedOnce(
	adapter: Adapter,
	timeZone: string,
	expressions: string[] = WALKED,
): () => unknown[] {
	let parsed: unknown[] | undefined;
	return () => {
		parsed ??= expressions.map((expression) => adapter.parse(expression, timeZone));
		return parsed;
	};
}

/** The next `RUNS` runs of every walked schedule in UTC, schedules parsed beforehand. */
const NEXT_UTC_CASE = caseFor(
	`next ${RUNS} runs of ${WALKED.length} schedules in UTC ×${WALKS}`,
	(adapter) => {
		let schedules = parsedOnce(adapter, "UTC");
		return () => {
			let runs: number[][] = [];
			for (let walk = 0; walk < WALKS; walk++) {
				runs = schedules().map((parsed) => adapter.next(parsed, UTC_START, RUNS));
			}
			return runs;
		};
	},
);

/** The same walk in New York from before each of its two daylight saving changes. */
const NEXT_ZONE_CASE = caseFor(
	`next ${RUNS} runs of ${WALKED.length} schedules across DST in ${ZONE} ×${WALKS}`,
	(adapter) => {
		let schedules = parsedOnce(adapter, ZONE);
		return () => {
			let runs: number[][] = [];
			for (let walk = 0; walk < WALKS; walk++) {
				runs = DST_STARTS.flatMap((start) =>
					schedules().map((parsed) => adapter.next(parsed, start, RUNS)),
				);
			}
			return runs;
		};
	},
);

/**
 * Every minute of New York's fall-back day, 25 hours, tested against every matched schedule,
 * `WALKS` times.
 */
const MATCH_CASE = caseFor(
	`match every minute of a DST day against ${MATCHED.length} schedules in ${ZONE} ×${WALKS}`,
	(adapter) => {
		let schedules = parsedOnce(adapter, ZONE, MATCHED);
		return () => {
			let matches: boolean[][] = [];
			for (let walk = 0; walk < WALKS; walk++) {
				matches = schedules().map((parsed) => {
					let matched: boolean[] = [];
					for (let minute = 0; minute < 25 * 60; minute++) {
						matched.push(adapter.match(parsed, MATCH_DAY + minute * 60_000));
					}
					return matched;
				});
			}
			return matches;
		};
	},
);

/** A scheduled handler's work: parse its expression and find the next run, in UTC. */
const ONE_SHOT_CASE = caseFor(`parse and next run in UTC ×${ONE_SHOTS}`, (adapter) => () => {
	let runs: number[] = [];
	for (let call = 0; call < ONE_SHOTS; call++) {
		runs = adapter.next(adapter.parse("*/5 * * * *", "UTC"), UTC_START + call * 60_000, 1);
	}
	return runs;
});

/**
 * Compares every output in its neutral form, so a library that walks to another instant or
 * matches another minute shows a verdict in place of its time.
 */
function verify(output: unknown, reference: unknown): string | undefined {
	let actual = JSON.stringify(neutral(output));
	let expected = JSON.stringify(neutral(reference));
	if (actual === expected) return undefined;
	return `answers ${actual.slice(0, 80)} where @sdxc/cron answers ${expected.slice(0, 80)}`;
}

export const SUITE: Suite = {
	layout: "tables",
	cases: [PARSE_CASE, NEXT_UTC_CASE, NEXT_ZONE_CASE, MATCH_CASE, ONE_SHOT_CASE],
	verify,
};
