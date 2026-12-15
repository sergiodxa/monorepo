/**
 * Holds the formatter's output steady across optimizations: every message below, formatted
 * with every value record in every configuration, gives the strings, parts and errors recorded
 * in `pinned.expected.json` (parts and errors as a digest); `PIN_WRITE=1` rewrites that file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

import { isSuccess } from "@sdxc/result";
import { expect, test } from "vitest";

import type { MessageFormatOptions, MessageFunction } from "./index.js";

import { MessageError, MessageFormat, parse } from "./index.js";

/** Messages covering text, variables, every default function, selection and fallbacks. */
const MESSAGES = [
	"Hello, world!",
	"Hello, {$name}!",
	"{$a} and {$b}",
	"{$n}",
	"{$n :number}",
	"{$n :integer}",
	"{$n :string}",
	"{$n :number minimumFractionDigits=2}",
	"{$n :number maximumFractionDigits=x}",
	"{$n :number useGrouping=never} {$n :integer useGrouping=always}",
	"{$n :number signDisplay=always} {$n :integer maximumSignificantDigits=2}",
	"{$n :number select=ordinal}",
	"{$n :number minimumFractionDigits=$m}",
	".input {$count :number}\n.match $count\n0 {{none}}\none {{one {$count}}}\n* {{{$count} many}}",
	".input {$n :number select=ordinal}\n.match $n\none {{{$n}st}}\ntwo {{{$n}nd}}\nfew {{{$n}rd}}\n* {{{$n}th}}",
	".input {$s :string}\n.match $s\nfoo {{FOO}}\né {{E-acute}}\n* {{other {$s}}}",
	".input {$s :string}\n.input {$n :number}\n.match $s $n\nfoo one {{a {$n}}}\nfoo * {{b {$n}}}\n* one {{c {$s}}}\n* * {{d {$s} {$n}}}",
	".input {$n :integer}\n.match $n\n1 {{exact one}}\none {{category one}}\n* {{other {$n}}}",
	".input {$n :number minimumFractionDigits=1}\n.match $n\n1.0 {{one point zero}}\n1 {{one}}\none {{category}}\n* {{other {$n}}}",
	".input {$n :number select=exact}\n.match $n\n1 {{one}}\n* {{other}}",
	".input {$n :number minimumIntegerDigits=3}\n.match $n\n007 {{seven}}\n* {{{$n}}}",
	".input {$n :number select=ordinal}\n.input {$m :number}\n.match $n $m\none one {{a}}\none * {{b}}\n* one {{c}}\n* * {{d}}",
	".input {$n :number select=$m}\n.match $n\none {{one}}\n* {{other}}",
	".input {$n}\n{{plain {$n}}}",
	".input {$n :number}\n{{{$n :number minimumFractionDigits=2} {$n :integer}}}",
	".input {$n :number maximumFractionDigits=1}\n{{{$n :number}}}",
	".local $x = {$n :number}\n{{{$x} {$x :integer}}}",
	".local $x = {|lit|}\n.local $y = {$x}\n{{{$y} {$x :string}}}",
	".local $x = {$n :number}\n.match $x\none {{one}}\n* {{other {$x}}}",
	"{$n :number u:dir=rtl} {$s :string u:id=x} {$s :string u:dir=ltr}",
	"{|literal|} {|lit| :number} {42 :number} {-1.5e3 :integer}",
	"{#b}bold{/b} {$name} {#img src=|a.png| u:id=i/}",
	"{$n :unknown} {:number} {$name :number}",
	"{$name :custom} {$n :custom}",
	"{$n :number u:dir=bogus}",
	"text with \\{escaped\\} braces and é and \u{1f600}",
] as const;

/** Sources for the parser alone: valid edge cases and errors, whose offsets must hold. */
const PARSE_SOURCES = [
	"",
	"plain text",
	"a\\{b\\}c\\|d\\\\e",
	"\u{1f600} {$x} \u00e9",
	"{{quoted}}",
	"  .input {$x :number} {{x}}  ",
	".local $y = {|a b| :string @attr=|v| @flag} {{{$y}}}",
	"{|q\\|{}| :ns:fn opt=1 o2=$v}",
	"{$\u200ex\u200f}",
	"{$e\u0301}",
	"{#tag a=1 b=$x @at/}{/tag @at}",
	"{ $x  :number   minimumFractionDigits = 2 }",
	".match $x\n* {{a}}",
	".input {$x :string}\n.match $x\n|a b| {{1}}\n\u00e9 {{2}}\n* {{3}}",
	".input {$x :string}\n.match $x\na {{1}}\na {{2}}\n* {{3}}",
	".input {$x :string}\n.match $x\ne\u0301 {{1}}\n\u00e9 {{2}}\n* {{3}}",
	".input {$x :string}\n.match $x\na {{1}}",
	".input {$x :number} .input {$x :number} {{}}",
	".local $x = {$x} {{}}",
	"{$x :number a=1 a=2} {",
	"{$x :number a=1 a=2}",
	"text } more",
	"bad \\q escape",
	"{$x",
	"{|unterminated",
	"\ud800 lone",
	"nul \u0000 char",
	"{#b}",
	"{:fn @a=1 :other}",
	".input {|lit|} {{x}}",
	".local$x = {1} {{}}",
	"{{a}} extra",
	".match $x $y\n* {{a}}",
	"{\ufdd0name}",
	"{$\u2028}",
	"{__proto__ __proto__=1}",
	"{$x :fn __proto__=1 @__proto__}",
	"{$x :fn __proto__=1 __proto__=2}",
];

/** Value records, each giving every variable a value of one shape. */
const VALUE_SETS: Record<string, unknown>[] = [
	{},
	{ name: "Ada", a: "x", b: "y", s: "foo", n: 1, m: 1, count: 1 },
	{ name: "Ada", a: "", b: "y", s: "bar", n: 0, m: 2, count: 0 },
	{ name: "שלום", s: "é", n: 2, m: 0, count: 2 },
	{ name: 42, s: "é", n: 1.5, m: 3, count: 1.5 },
	{ name: "x", s: "foo", n: 1234567.891, m: 1, count: 1234567.891 },
	{ s: "foo", n: -3, m: 1, count: -1 },
	{ s: "foo", n: 7, m: 21, count: 7 },
	{ s: "foo", n: 23, m: 22, count: 23 },
	{ s: 5, n: "42", m: "1", count: "1" },
	{ s: "foo", n: "abc", m: "x", count: "abc" },
	{ s: "foo", n: Number.NaN, m: Number.POSITIVE_INFINITY, count: Number.NaN },
	{ s: "foo", n: 10n, m: 1n, count: 1n },
	{ s: "foo", n: new Number(2), m: 1, count: new Number(1) },
	{ name: { toString: () => "obj" }, s: null, n: null, count: undefined },
	{ name: "Ada", s: "ordinal", n: 1, m: "ordinal", count: 11 },
	{ é: "nfd key", n: 101, m: 102, count: 1_000_000 },
];

/** Locales and options the messages are compiled with. */
const CONFIGS: Array<{ locale: string; options?: MessageFormatOptions }> = [
	{ locale: "en" },
	{ locale: "en", options: { bidiIsolation: "none" } },
	{ locale: "he" },
	{ locale: "pl" },
	{ locale: "en", options: { dir: "rtl" } },
	{ locale: "en", options: { functions: { custom: customFunction(), number: customFunction() } } },
];

/** A custom function that formats its operand in brackets and selects its text. */
function customFunction(): MessageFunction {
	return (context, _options, input) => ({
		type: "custom",
		locale: context.locales[0] ?? "und",
		dir: "ltr",
		source: context.source,
		selectKeys: (keys) => keys.filter((key) => key === String(input)),
		toParts: () => [{ type: "custom", source: context.source, value: `[${String(input)}]` }],
		toString: () => `[${String(input)}]`,
	});
}

/** Each call's string, then one digest of every call's parts and errors; or the constructor's error. */
function outcome(source: string, config: (typeof CONFIGS)[number]) {
	let formatter: MessageFormat;
	try {
		formatter = new MessageFormat(config.locale, source, config.options);
	} catch (error) {
		return { error: error instanceof MessageError ? error.type : String(error) };
	}
	let calls = VALUE_SETS.map((values) => {
		let errors: string[] = [];
		let collect = (error: Error) =>
			errors.push(error instanceof MessageError ? `${error.type} ${error.source}` : error.name);
		let text = formatter.format(values, collect);
		let parts = JSON.stringify(formatter.formatToParts(values, collect), (_key, value: unknown) =>
			typeof value === "bigint" ? `${value}n` : value,
		);
		return { text, parts, errors };
	});
	return {
		texts: calls.map((call) => call.text),
		digest: digest(JSON.stringify(calls.map((call) => [call.parts, call.errors]))),
	};
}

/** A short digest of parts and errors, which keeps the recorded file small. */
function digest(text: string) {
	return createHash("sha256").update(text).digest("base64").slice(0, 12);
}

/** Every outcome, keyed by configuration and message. */
function outcomes() {
	let all: Record<string, unknown> = {};
	for (let config of CONFIGS) {
		for (let source of MESSAGES) {
			all[
				`${JSON.stringify({ ...config, options: Object.keys(config.options ?? {}) })} ${source}`
			] = outcome(source, config);
		}
	}
	for (let source of PARSE_SOURCES) {
		let result = parse(source);
		all[`parse ${source}`] = isSuccess(result)
			? digest(JSON.stringify(result.data))
			: `${result.error.type} ${result.error.start}`;
	}
	return all;
}

/** The recorded outcomes, read beside this file. */
const EXPECTED_URL = new URL("./pinned.expected.json", import.meta.url);

test("formatting matches the recorded output", () => {
	let actual = outcomes();
	if (process.env.PIN_WRITE === "1") writeFileSync(EXPECTED_URL, `${JSON.stringify(actual)}\n`);
	expect(actual).toEqual(JSON.parse(readFileSync(EXPECTED_URL, "utf8")));
});
