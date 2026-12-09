/**
 * Conformance against Shopify's liquid-spec: every vendored case parses, evaluates and
 * renders to HTML, and must print the expected output, or fail when the case expects an
 * error. Cases whose values follow JavaScript rather than Ruby are listed with the reason.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFileSync } from "node:fs";

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Liquid as LiquidTypes } from "../index.js";

import { toHTML } from "../html/index.js";
import { Liquid } from "../index.js";

/** One liquid-spec case, as the converter wrote it from the suite's YAML. */
interface SpecCase {
	name: string;
	file: string;
	template: string;
	environment?: Record<string, unknown>;
	filesystem?: Record<string, string>;
	expected?: string;
	expectedPattern?: string;
	errors?: { parse_error?: string[]; render_error?: string[] };
}

/** What running a case produced: the rendered output, or the error that stopped it. */
type Outcome = { output: string } | { error: string };

/** The moment the suite freezes the clock at, read in UTC. */
const NOW = new Date("2024-01-01T00:01:58Z");

/** Every vendored case, read once. */
const CASES = JSON.parse(
	readFileSync(new URL("./liquid-spec/cases.json", import.meta.url), "utf8"),
) as SpecCase[];

/** Ruby prints a float with a fractional part, `2.0` and `1.0e-27`; JavaScript has one number type. */
const FLOAT = "Ruby prints floats as 2.0, JavaScript as 2";

/** A literal such as `7.0` is the integer 7 in JavaScript, so `divided_by` divides as integers. */
const FLOAT_LITERAL = "7.0 is the integer 7 in JavaScript";

/**
 * Ruby turns an array or hash into text by inspecting it, `["a", "b"]` and `{"a"=>1}`; this
 * package joins an array's items and prints a hash as JSON, `{"a":1}`.
 */
const INSPECT =
	"Ruby inspects arrays and hashes, this package joins arrays and prints hashes as JSON";

/** Ruby's `Integer#size` is the integer's width in bytes, 8. */
const INTEGER_SIZE = "Ruby's Integer#size is 8 bytes";

/**
 * Cases where this package follows JavaScript values instead of Ruby's, keyed by case
 * name. Each still runs, as an expected failure, so a case that starts passing is noticed.
 */
const KNOWN_DIFFERENCES: Record<string, string> = {
	"Float serialization with very long float": FLOAT,
	"Float serialization with zero in decimal place": FLOAT,
	"StandardFilterTest#test_abs_274595c0": FLOAT,
	"StandardFilterTest#test_base64_encode_f5c3c752": FLOAT,
	"StandardFilterTest#test_base64_url_safe_encode_1fa6d8d7": FLOAT,
	"StandardFilterTest#test_capitalize_d4c32ba1": FLOAT,
	"StandardFilterTest#test_compact_31ab8fc4": FLOAT,
	"StandardFilterTest#test_default_3bce02da": FLOAT,
	"StandardFilterTest#test_downcase_54ac9796": FLOAT,
	"StandardFilterTest#test_escape_7227a9c0": FLOAT,
	"StandardFilterTest#test_escape_once_e05388e6": FLOAT,
	"StandardFilterTest#test_h_463c04cc": FLOAT,
	"StandardFilterTest#test_join_a91697b6": FLOAT,
	"StandardFilterTest#test_lstrip_fa920ab5": FLOAT,
	"StandardFilterTest#test_newline_to_br_11c10291": FLOAT,
	"StandardFilterTest#test_reverse_9e752362": FLOAT,
	"StandardFilterTest#test_rstrip_96ef0d31": FLOAT,
	"StandardFilterTest#test_sort_14640d53": FLOAT,
	"StandardFilterTest#test_sort_natural_75499166": FLOAT,
	"StandardFilterTest#test_squish_b113029b": FLOAT,
	"StandardFilterTest#test_strip_c0377ace": FLOAT,
	"StandardFilterTest#test_strip_html_3e205680": FLOAT,
	"StandardFilterTest#test_strip_newlines_1772e69d": FLOAT,
	"StandardFilterTest#test_sum_2785463a": FLOAT,
	"StandardFilterTest#test_sum_d4e0176c": FLOAT,
	"StandardFilterTest#test_truncate_216dab95": FLOAT,
	"StandardFilterTest#test_truncatewords_54c75947": FLOAT,
	"StandardFilterTest#test_uniq_5c4d3b4a": FLOAT,
	"StandardFilterTest#test_upcase_da3c7369": FLOAT,
	"StandardFilterTest#test_url_decode_70f03eef": FLOAT,
	"StandardFilterTest#test_url_encode_26a6b4f3": FLOAT,
	"StandardFiltersTest#test_plus_79568f07": FLOAT,
	"StandardFiltersTest#test_sum_of_negative_floats_89e40968": FLOAT,
	case_body_state_advances_per_matching_render: FLOAT,
	string_to_float_in_plus: FLOAT,
	"StandardFiltersTest#test_divided_by_8bcc9e2a": FLOAT_LITERAL,
	divided_by_with_float: FLOAT_LITERAL,
	filter_divided_by_float: FLOAT_LITERAL,
	"HashRenderingTest#test_hash_with_escape_filter_68cfca7c": INSPECT,
	"HashRenderingTest#test_hash_with_url_encode_filter_268475df": INSPECT,
	"StandardFilterTest#test_base64_encode_3b4b7075": INSPECT,
	"StandardFilterTest#test_base64_encode_5eae5d9e": INSPECT,
	"StandardFilterTest#test_base64_encode_d7f23ad8": INSPECT,
	"StandardFilterTest#test_base64_url_safe_encode_4aece6f5": INSPECT,
	"StandardFilterTest#test_base64_url_safe_encode_65789965": INSPECT,
	"StandardFilterTest#test_base64_url_safe_encode_84911ee7": INSPECT,
	"StandardFilterTest#test_capitalize_cd2af2ea": INSPECT,
	"StandardFilterTest#test_downcase_e9ff2ac8": INSPECT,
	"StandardFilterTest#test_escape_70a99bc2": INSPECT,
	"StandardFilterTest#test_escape_9ad53a32": INSPECT,
	"StandardFilterTest#test_escape_fa9d5e38": INSPECT,
	"StandardFilterTest#test_escape_once_06b6f716": INSPECT,
	"StandardFilterTest#test_escape_once_0fadc690": INSPECT,
	"StandardFilterTest#test_escape_once_81e5b732": INSPECT,
	"StandardFilterTest#test_h_90aa2f49": INSPECT,
	"StandardFilterTest#test_h_a130045d": INSPECT,
	"StandardFilterTest#test_h_fd09005f": INSPECT,
	"StandardFilterTest#test_lstrip_8da3db70": INSPECT,
	"StandardFilterTest#test_newline_to_br_652ed44a": INSPECT,
	"StandardFilterTest#test_rstrip_c4b432ac": INSPECT,
	"StandardFilterTest#test_squish_6301637d": INSPECT,
	"StandardFilterTest#test_strip_298c499e": INSPECT,
	"StandardFilterTest#test_strip_html_7fcf0dc6": INSPECT,
	"StandardFilterTest#test_strip_newlines_7c67b363": INSPECT,
	"StandardFilterTest#test_truncate_979dbf2a": INSPECT,
	"StandardFilterTest#test_truncatewords_1c9eaf37": INSPECT,
	"StandardFilterTest#test_upcase_a8ff5b68": INSPECT,
	"StandardFilterTest#test_url_decode_cd71baf1": INSPECT,
	"StandardFilterTest#test_url_encode_41ca8a5e": INSPECT,
	"StandardFilterTest#test_url_encode_60c8b46a": INSPECT,
	"StandardFilterTest#test_url_encode_c6096ddb": INSPECT,
	"StandardFilterTest#test_size_11612dc3": INTEGER_SIZE,
	"StandardFilterTest#test_size_c240c6f9": INTEGER_SIZE,
	"StandardFilterTest#test_size_cca95d86": INTEGER_SIZE,
	filter_hash_properties_first_last_size: INTEGER_SIZE,
	filter_int_global_first_last_size: INTEGER_SIZE,
	filter_int_size_is_byte_size: INTEGER_SIZE,
	filter_negative_int_size: INTEGER_SIZE,
	filter_vs_property_int_equivalence: INTEGER_SIZE,
	filter_zero_values_first_last_size: INTEGER_SIZE,
};

/**
 * The suite's file system as partials. Like Liquid's test file system, a lookup ignores
 * case and an optional `.liquid` extension. A partial that fails to parse is left out, so
 * the template that includes it reports it as missing.
 */
function partials(filesystem: Record<string, string> = {}): Record<string, LiquidTypes.Template> {
	let found: Record<string, LiquidTypes.Template> = {};
	for (let [file, source] of Object.entries(filesystem)) {
		let parsed = Liquid.parse(String(source));
		if (isFailure(parsed)) continue;
		found[fileName(file)] = parsed.data;
	}
	return new Proxy(found, {
		get: (target, name) => (typeof name === "string" ? target[fileName(name)] : undefined),
	});
}

/** A partial's name as the file system compares it. */
function fileName(name: string): string {
	return name.toLowerCase().replace(/\.liquid$/, "");
}

/** Reads a Ruby regular expression, whose inline `(?m)` lets `.` match newlines. */
function pattern(source: string): RegExp {
	if (source.startsWith("(?m)")) return new RegExp(source.slice(4), "s");
	return new RegExp(source);
}

/**
 * Parses, evaluates and renders one case. The suite's environment is Liquid's static
 * environment, which partials see too, so it goes in as globals.
 */
function run(spec: SpecCase): Outcome {
	let parsed = Liquid.parse(spec.template);
	if (isFailure(parsed)) return { error: parsed.error.message };
	let evaluated = Liquid.evaluate(parsed.data, {
		globals: structuredClone(spec.environment ?? {}),
		partials: partials(spec.filesystem),
		now: NOW,
	});
	if (isFailure(evaluated)) return { error: evaluated.error.message };
	return { output: toHTML(evaluated.data) };
}

/**
 * Checks an outcome against the case. A case expecting an error passes on a parse or
 * render failure, or on output carrying Liquid's inline error, which is how this package
 * reports what Ruby raises.
 */
function check(spec: SpecCase, outcome: Outcome): void {
	if (spec.errors) {
		let failed = "error" in outcome || /Liquid (syntax )?error/.test(outcome.output);
		expect(failed, `expected an error, got ${JSON.stringify(outcome)}`).toBe(true);
		return;
	}
	if (!("output" in outcome)) return expect.fail(`unexpected error: ${outcome.error}`);
	if (spec.expectedPattern) expect(outcome.output).toMatch(pattern(spec.expectedPattern));
	else expect(outcome.output).toBe(spec.expected);
}

describe("liquid-spec", () => {
	let files = new Map<string, SpecCase[]>();
	for (let spec of CASES) files.set(spec.file, [...(files.get(spec.file) ?? []), spec]);
	for (let [file, specs] of files) {
		describe(file, () => {
			for (let spec of specs) {
				let reason = KNOWN_DIFFERENCES[spec.name];
				if (reason) test.fails(`${spec.name} (${reason})`, () => check(spec, run(spec)));
				else test(spec.name, () => check(spec, run(spec)));
			}
		});
	}
});
