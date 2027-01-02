/**
 * The filters a placeholder pipes its value through, built on `@sdxc/strings`. Case filters work
 * on each `/` segment, so a nested name such as `users/show-page` keeps its folders while its
 * words change case.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import {
	camelize,
	dasherize,
	humanize,
	pluralize,
	singularize,
	slugify,
	titleize,
	underscore,
} from "@sdxc/strings";

/** Turns one text value into another. */
export type Filter = (value: string) => string;

/** Names of ASCII letters, digits, `_`, `-` and `/`, which {@link recase} answers in one pass. */
const PLAIN = /^[\w/-]*$/;

/** How {@link recase} writes the words of a name. */
interface Casing {
	/** Written between two words. */
	separator: "_" | "-" | "";
	/** Writes a separator for every `_` and run of `-`, where the others write one for them all. */
	keep: boolean;
	/** Capitalizes the first letter of every word after the first. */
	capital: boolean;
	/** Capitalizes the first letter of the first word of each segment too. */
	first: boolean;
}

/** The casings of the filters that run on {@link recase}. */
const CASINGS = {
	camel: { separator: "", keep: false, capital: true, first: false },
	pascal: { separator: "", keep: false, capital: true, first: true },
	kebab: { separator: "-", keep: false, capital: false, first: false },
	snake: { separator: "_", keep: true, capital: false, first: false },
} as const satisfies Record<string, Casing>;

/**
 * A {@link PLAIN} name with its words in `casing`, each `/` segment on its own. A word starts
 * after a separator, at a capital following a lowercase letter or digit, and at the last capital
 * of a run followed by a lowercase letter (`HTTPLog` is `HTTP` and `Log`).
 */
function recase(value: string, casing: Casing): string {
	let { separator, keep, capital, first } = casing;
	let out = "";
	/** Where the run of characters copied unchanged starts. */
	let from = 0;
	let raise = first;
	/** A word has been written in this segment. */
	let started = false;
	let previous = 47;
	for (let index = 0; index < value.length; index++) {
		let code = value.charCodeAt(index);
		if (code >= 97) {
			if (raise) {
				out += value.slice(from, index) + String.fromCharCode(code - 32);
				from = index + 1;
				raise = false;
			}
			started = true;
		} else if (code >= 65 && code <= 90) {
			let next = value.charCodeAt(index + 1);
			let starts =
				previous >= 97 ||
				(previous >= 48 && previous <= 57) ||
				(previous >= 65 && previous <= 90 && next >= 97);
			out += value.slice(from, index);
			if (starts) out += separator;
			out += raise || (starts && capital) ? value.charAt(index) : String.fromCharCode(code + 32);
			from = index + 1;
			raise = false;
			started = true;
		} else if (code === 95 || code === 45) {
			out += value.slice(from, index);
			from = index + 1;
			let repeated = previous === code && code === 45;
			if (!repeated && (keep || (previous !== 95 && previous !== 45))) out += separator;
			raise = capital && (first || started);
		} else if (code === 47) {
			raise = first;
			started = false;
		} else {
			raise = false;
			started = true;
		}
		previous = code;
	}
	return from === 0 ? value : out + value.slice(from);
}

/** A case filter: one pass over a plain name, and `fallback` for spaces and other alphabets. */
function caseFilter(casing: Casing, fallback: Filter): Filter {
	return (value) => (PLAIN.test(value) ? recase(value, casing) : fallback(value));
}

/** `transform` applied to each `/` segment of `value`. */
function perSegment(transform: Filter): Filter {
	return (value) => value.split("/").map(transform).join("/");
}

/** A segment in snake case, whatever case it arrived in. */
function snake(segment: string): string {
	return underscore(segment.trim().replaceAll(/[\s-]+/g, "_"));
}

/** Every filter a stub can use without the caller adding any. */
export const FILTERS: Readonly<Record<string, Filter>> = {
	camel: caseFilter(
		CASINGS.camel,
		perSegment((segment) => camelize(snake(segment))),
	),
	pascal: caseFilter(
		CASINGS.pascal,
		perSegment((segment) => camelize(snake(segment), { upperFirst: true })),
	),
	kebab: caseFilter(
		CASINGS.kebab,
		perSegment((segment) => dasherize(snake(segment))),
	),
	snake: caseFilter(CASINGS.snake, perSegment(snake)),
	humanize: perSegment((segment) => humanize(snake(segment))),
	title: perSegment((segment) => titleize(humanize(snake(segment)))),
	slug: (value) => slugify(value),
	plural: (value) => pluralize(value),
	singular: (value) => singularize(value),
	upper: (value) => value.toUpperCase(),
	lower: (value) => value.toLowerCase(),
	upperFirst: (value) => value.charAt(0).toUpperCase() + value.slice(1),
	lowerFirst: (value) => value.charAt(0).toLowerCase() + value.slice(1),
	base: (value) => value.split("/").at(-1) ?? "",
};
