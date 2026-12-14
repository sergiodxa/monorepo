/**
 * Every case the semver benchmarks time: validating a registry listing, sorting it, testing
 * each version against a caret rule and evaluating version rules stored as data, against
 * semver and compare-versions. `bun run bench --only semver` reads this.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";

import { defineCase } from "@sdxc/bench";
import {
	compare as compareVersionsOperator,
	compareVersions,
	satisfies as compareVersionsSatisfies,
	validateStrict,
} from "compare-versions";
import semver from "semver";

import type { SemVerComparison } from "../src/index.js";

import { compare, isSemVer, parse, satisfies } from "../src/index.js";

import { publishedVersions } from "./corpus.js";

/** How many versions the validating and rule cases read in one call. */
const VERSIONS = 20_000;

/** How many versions the parsing case reads in one call, enough that every call collects. */
const PARSED = 100_000;

/** How many versions the sorting case orders in one call, a few milliseconds of work. */
const SORTED = 5_000;

/** The release a caret rule is written against, with no prerelease of its own in the corpus. */
const CARET_BASE = "2.3.1";

/** The comparisons rules use, weighted as a feature-flag table holds them. */
const RULE_COMPARISONS: SemVerComparison[] = [">=", ">=", ">=", "<", "^", "^", "~", "=", ">", "<="];

/** The elements both libraries' parsed versions carry. */
interface SemVerElements {
	major: number;
	minor: number;
	patch: number;
	prerelease: (string | number)[];
}

/** One stored rule and the version it is evaluated for. */
interface Rule {
	value: string;
	comparison: SemVerComparison;
	against: string;
}

/** semver's answer for each comparison, with prereleases taking part as they do in this package. */
const SEMVER_RELATIONS: Record<SemVerComparison, (value: string, against: string) => boolean> = {
	"=": (value, against) => semver.eq(value, against),
	"!=": (value, against) => semver.neq(value, against),
	"<": (value, against) => semver.lt(value, against),
	"<=": (value, against) => semver.lte(value, against),
	">": (value, against) => semver.gt(value, against),
	">=": (value, against) => semver.gte(value, against),
	"~": (value, against) => semver.satisfies(value, `~${against}`, { includePrerelease: true }),
	"^": (value, against) => semver.satisfies(value, `^${against}`, { includePrerelease: true }),
};

/** compare-versions' answer for each comparison: an operator compare, or a range for `~` and `^`. */
function compareVersionsRelation(value: string, comparison: SemVerComparison, against: string) {
	if (comparison === "~" || comparison === "^") {
		return compareVersionsSatisfies(value, `${comparison}${against}`);
	}
	return compareVersionsOperator(value, against, comparison);
}

/**
 * Compares two outputs element by element, so a verdict names the first input on which a
 * library answers differently.
 */
function verify(output: unknown, reference: unknown): string | undefined {
	if (!Array.isArray(output) || !Array.isArray(reference)) return "not a list";
	if (output.length !== reference.length) {
		return `${output.length} answers, not ${reference.length}`;
	}
	for (let index = 0; index < reference.length; index++) {
		let one = neutral(output[index]);
		let other = neutral(reference[index]);
		if (one !== other) {
			return `answers ${JSON.stringify(one)} at ${index}, not ${JSON.stringify(other)}`;
		}
	}
	return undefined;
}

/**
 * One form for a parsed version from either library, so semver's numeric prerelease
 * identifiers compare equal to this package's strings; any other answer stays as it is.
 */
function neutral(value: unknown): unknown {
	if (typeof value !== "object" || value === null) return value;
	let { major, minor, patch, prerelease } = value as SemVerElements;
	return `${major}.${minor}.${patch}-${prerelease.join(".")}`;
}

/** Releases from the corpus with a non-zero patch, the versions rules are written against. */
function ruleTargets(versions: string[]): string[] {
	return versions.filter((version) => !version.includes("-") && !version.endsWith(".0"));
}

/** A table of stored rules, each paired with a version from the listing. */
function rules(count: number): Rule[] {
	let versions = publishedVersions(count, { invalid: false });
	let targets = ruleTargets(versions);
	return versions.map((value, index) => ({
		value,
		comparison: RULE_COMPARISONS[index % RULE_COMPARISONS.length] ?? ">=",
		against: targets[(index * 7) % targets.length] ?? CARET_BASE,
	}));
}

/** Validating a registry listing in which one entry in twenty is no version. */
const VALIDATE_CASE: BenchCase = defineCase({
	name: `validate ${VERSIONS.toLocaleString("en")} published versions`,
	input: () => publishedVersions(VERSIONS, { invalid: true }),
	libraries: [
		{ name: "@sdxc/semver", run: (input) => input.map((text) => isSemVer(text)) },
		{
			name: "semver",
			package: "semver",
			run: (input) => input.map((text) => semver.valid(text) !== null),
		},
		{
			name: "compare-versions",
			package: "compare-versions",
			run: (input) => input.map((text) => validateStrict(text)),
		},
	],
});

/** Reading every entry of a listing into its elements, `null` for text that is no version. */
const PARSE_CASE: BenchCase = defineCase({
	name: `parse ${PARSED.toLocaleString("en")} published versions`,
	input: () => publishedVersions(PARSED, { invalid: true }),
	libraries: [
		{
			name: "@sdxc/semver",
			run: (input) =>
				input.map((text) => {
					let result = parse(text);
					return result.status === "success" ? result.data : null;
				}),
		},
		{ name: "semver", package: "semver", run: (input) => input.map((text) => semver.parse(text)) },
	],
});

/** Sorting a shuffled listing oldest first, prereleases included. */
const SORT_CASE: BenchCase = defineCase({
	name: `sort ${SORTED.toLocaleString("en")} published versions`,
	input: () => publishedVersions(SORTED, { invalid: false }),
	libraries: [
		{ name: "@sdxc/semver", run: (input) => [...input].sort(compare) },
		{ name: "semver", package: "semver", run: (input) => [...input].sort(semver.compare) },
		{
			name: "compare-versions",
			package: "compare-versions",
			run: (input) => [...input].sort(compareVersions),
		},
	],
});

/** Testing every version in a listing against one caret rule, as an upgrade check does. */
const CARET_CASE: BenchCase = defineCase({
	name: `test ${VERSIONS.toLocaleString("en")} versions against ^${CARET_BASE}`,
	input: () => publishedVersions(VERSIONS, { invalid: false }),
	libraries: [
		{
			name: "@sdxc/semver",
			run: (input) => input.map((version) => satisfies(version, "^", CARET_BASE)),
		},
		{
			name: "semver",
			package: "semver",
			run: (input) => input.map((version) => SEMVER_RELATIONS["^"](version, CARET_BASE)),
		},
		{
			name: "compare-versions",
			package: "compare-versions",
			run: (input) => input.map((version) => compareVersionsRelation(version, "^", CARET_BASE)),
		},
	],
});

/** Evaluating rules stored as data, each with its own comparison and version. */
const RULES_CASE: BenchCase = defineCase({
	name: `evaluate ${VERSIONS.toLocaleString("en")} stored version rules`,
	input: () => rules(VERSIONS),
	libraries: [
		{
			name: "@sdxc/semver",
			run: (input) => input.map((rule) => satisfies(rule.value, rule.comparison, rule.against)),
		},
		{
			name: "semver",
			package: "semver",
			run: (input) =>
				input.map((rule) => SEMVER_RELATIONS[rule.comparison](rule.value, rule.against)),
		},
		{
			name: "compare-versions",
			package: "compare-versions",
			run: (input) =>
				input.map((rule) => compareVersionsRelation(rule.value, rule.comparison, rule.against)),
		},
	],
});

export const SUITE: Suite = {
	layout: "tables",
	verify,
	cases: [VALIDATE_CASE, PARSE_CASE, SORT_CASE, CARET_CASE, RULES_CASE],
};
