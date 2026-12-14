/**
 * Outcome tables recorded from the reader and writer before their hot paths were rewritten:
 * rows, warnings and failure lines for tricky text, and the text or failure for every cell
 * type under each delimiter, so a faster version must answer exactly as the slow one did.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { Cell, Delimiter, ParseOptions, Parsed, WriteOptions } from "./lib/types.js";

import { CSVParseError, CSVStringifyError } from "./lib/errors.js";
import { parse } from "./lib/parse.js";
import { stringify } from "./lib/stringify.js";

/** Text, reader settings, and the rows and warnings or the failure it produced. */
const READS: [string, { header: boolean; delimiter: Delimiter }, unknown][] = [
	["", { header: true, delimiter: "," }, { rows: [], warnings: [] }],
	["", { header: false, delimiter: "," }, { rows: [], warnings: [] }],
	["\uFEFF", { header: true, delimiter: "," }, { rows: [], warnings: [] }],
	["\uFEFF", { header: false, delimiter: "," }, { rows: [], warnings: [] }],
	[
		"\uFEFFa,b\r\n1,2",
		{ header: true, delimiter: "," },
		{ rows: [{ a: "1", b: "2" }], warnings: [] },
	],
	[
		"\uFEFFa,b\r\n1,2",
		{ header: false, delimiter: "," },
		{
			rows: [
				["a", "b"],
				["1", "2"],
			],
			warnings: [],
		},
	],
	["a", { header: true, delimiter: "," }, { rows: [], warnings: [] }],
	["a", { header: false, delimiter: "," }, { rows: [["a"]], warnings: [] }],
	["a,", { header: true, delimiter: "," }, { rows: [], warnings: [] }],
	["a,", { header: false, delimiter: "," }, { rows: [["a", ""]], warnings: [] }],
	[",", { header: true, delimiter: "," }, { error: 'Duplicate header "" at line 1', line: 1 }],
	[",", { header: false, delimiter: "," }, { rows: [["", ""]], warnings: [] }],
	[
		",,\r\n,,",
		{ header: true, delimiter: "," },
		{ error: 'Duplicate header "" at line 1', line: 1 },
	],
	[
		",,\r\n,,",
		{ header: false, delimiter: "," },
		{
			rows: [
				["", "", ""],
				["", "", ""],
			],
			warnings: [],
		},
	],
	[
		"a,b\r\n1,2\r\n",
		{ header: true, delimiter: "," },
		{ rows: [{ a: "1", b: "2" }], warnings: [] },
	],
	[
		"a,b\r\n1,2\r\n",
		{ header: false, delimiter: "," },
		{
			rows: [
				["a", "b"],
				["1", "2"],
			],
			warnings: [],
		},
	],
	["a,b\n1,2\n", { header: true, delimiter: "," }, { rows: [{ a: "1", b: "2" }], warnings: [] }],
	[
		"a,b\n1,2\n",
		{ header: false, delimiter: "," },
		{
			rows: [
				["a", "b"],
				["1", "2"],
			],
			warnings: [],
		},
	],
	["a,b\r1,2\r", { header: true, delimiter: "," }, { rows: [{ a: "1", b: "2" }], warnings: [] }],
	[
		"a,b\r1,2\r",
		{ header: false, delimiter: "," },
		{
			rows: [
				["a", "b"],
				["1", "2"],
			],
			warnings: [],
		},
	],
	[
		"a,b\r\n\r\n\r\n1,2",
		{ header: true, delimiter: "," },
		{ rows: [{ a: "1", b: "2" }], warnings: [] },
	],
	[
		"a,b\r\n\r\n\r\n1,2",
		{ header: false, delimiter: "," },
		{
			rows: [
				["a", "b"],
				["1", "2"],
			],
			warnings: [],
		},
	],
	[
		"\r\n\r\na,b\r\n1,2",
		{ header: true, delimiter: "," },
		{ rows: [{ a: "1", b: "2" }], warnings: [] },
	],
	[
		"\r\n\r\na,b\r\n1,2",
		{ header: false, delimiter: "," },
		{
			rows: [
				["a", "b"],
				["1", "2"],
			],
			warnings: [],
		},
	],
	[
		"\r\n\r\nid,id\r\n1,2",
		{ header: true, delimiter: "," },
		{ error: 'Duplicate header "id" at line 3', line: 3 },
	],
	[
		"\r\n\r\nid,id\r\n1,2",
		{ header: false, delimiter: "," },
		{
			rows: [
				["id", "id"],
				["1", "2"],
			],
			warnings: [],
		},
	],
	[
		"a,b\r\n1,2,3\r\n4,5",
		{ header: true, delimiter: "," },
		{ error: "Expected 2 fields, found 3 at line 2", line: 2 },
	],
	[
		"a,b\r\n1,2,3\r\n4,5",
		{ header: false, delimiter: "," },
		{ error: "Expected 2 fields, found 3 at line 2", line: 2 },
	],
	[
		'a,b\r\n1\r\n2,"open',
		{ header: true, delimiter: "," },
		{ error: "Unterminated quoted field at line 3", line: 3 },
	],
	[
		'a,b\r\n1\r\n2,"open',
		{ header: false, delimiter: "," },
		{ error: "Unterminated quoted field at line 3", line: 3 },
	],
	['a\r\n""', { header: true, delimiter: "," }, { rows: [{ a: "" }], warnings: [] }],
	['a\r\n""', { header: false, delimiter: "," }, { rows: [["a"], [""]], warnings: [] }],
	['a\r\n""\r\n', { header: true, delimiter: "," }, { rows: [{ a: "" }], warnings: [] }],
	['a\r\n""\r\n', { header: false, delimiter: "," }, { rows: [["a"], [""]], warnings: [] }],
	[
		'a,b\r\n"x""y",""""',
		{ header: true, delimiter: "," },
		{ rows: [{ a: 'x"y', b: '"' }], warnings: [] },
	],
	[
		'a,b\r\n"x""y",""""',
		{ header: false, delimiter: "," },
		{
			rows: [
				["a", "b"],
				['x"y', '"'],
			],
			warnings: [],
		},
	],
	[
		'a,b\r\n"line\r\nbreak","lf\nonly"',
		{ header: true, delimiter: "," },
		{ rows: [{ a: "line\r\nbreak", b: "lf\nonly" }], warnings: [] },
	],
	[
		'a,b\r\n"line\r\nbreak","lf\nonly"',
		{ header: false, delimiter: "," },
		{
			rows: [
				["a", "b"],
				["line\r\nbreak", "lf\nonly"],
			],
			warnings: [],
		},
	],
	[
		'a,b\r\n"cr\ronly",2\r\n3',
		{ header: true, delimiter: "," },
		{ error: "Expected 2 fields, found 1 at line 4", line: 4 },
	],
	[
		'a,b\r\n"cr\ronly",2\r\n3',
		{ header: false, delimiter: "," },
		{ error: "Expected 2 fields, found 1 at line 4", line: 4 },
	],
	[
		'a,b\r\n"x"y,2',
		{ header: true, delimiter: "," },
		{ error: "Unexpected text after a closing quote at line 2", line: 2 },
	],
	[
		'a,b\r\n"x"y,2',
		{ header: false, delimiter: "," },
		{ error: "Unexpected text after a closing quote at line 2", line: 2 },
	],
	[
		'a,b\r\n"x" ,2',
		{ header: true, delimiter: "," },
		{ error: "Unexpected text after a closing quote at line 2", line: 2 },
	],
	[
		'a,b\r\n"x" ,2',
		{ header: false, delimiter: "," },
		{ error: "Unexpected text after a closing quote at line 2", line: 2 },
	],
	[
		'a,b\r\nx"y,"z"\r\nw"","v"',
		{ header: true, delimiter: "," },
		{
			rows: [
				{ a: 'x"y', b: "z" },
				{ a: 'w""', b: "v" },
			],
			warnings: [
				{ line: 2, message: "Bare quote inside an unquoted field kept as text" },
				{ line: 3, message: "Bare quote inside an unquoted field kept as text" },
			],
		},
	],
	[
		'a,b\r\nx"y,"z"\r\nw"","v"',
		{ header: false, delimiter: "," },
		{
			rows: [
				["a", "b"],
				['x"y', "z"],
				['w""', "v"],
			],
			warnings: [
				{ line: 2, message: "Bare quote inside an unquoted field kept as text" },
				{ line: 3, message: "Bare quote inside an unquoted field kept as text" },
			],
		},
	],
	[
		'q"1,q"2\r\nq"3,q"4',
		{ header: true, delimiter: "," },
		{
			rows: [{ 'q"1': 'q"3', 'q"2': 'q"4' }],
			warnings: [
				{ line: 1, message: "Bare quote inside an unquoted field kept as text" },
				{ line: 1, message: "Bare quote inside an unquoted field kept as text" },
				{ line: 2, message: "Bare quote inside an unquoted field kept as text" },
				{ line: 2, message: "Bare quote inside an unquoted field kept as text" },
			],
		},
	],
	[
		'q"1,q"2\r\nq"3,q"4',
		{ header: false, delimiter: "," },
		{
			rows: [
				['q"1', 'q"2'],
				['q"3', 'q"4'],
			],
			warnings: [
				{ line: 1, message: "Bare quote inside an unquoted field kept as text" },
				{ line: 1, message: "Bare quote inside an unquoted field kept as text" },
				{ line: 2, message: "Bare quote inside an unquoted field kept as text" },
				{ line: 2, message: "Bare quote inside an unquoted field kept as text" },
			],
		},
	],
	[
		'a,b\r\n"multi\r\nline"\r\n1,2,3',
		{ header: true, delimiter: "," },
		{ error: "Expected 2 fields, found 1 at line 2", line: 2 },
	],
	[
		'a,b\r\n"multi\r\nline"\r\n1,2,3',
		{ header: false, delimiter: "," },
		{ error: "Expected 2 fields, found 1 at line 2", line: 2 },
	],
	[
		'a;b\r\n1;"2;3"',
		{ header: true, delimiter: "," },
		{
			rows: [{ "a;b": '1;"2;3"' }],
			warnings: [{ line: 2, message: "Bare quote inside an unquoted field kept as text" }],
		},
	],
	[
		'a;b\r\n1;"2;3"',
		{ header: false, delimiter: "," },
		{
			rows: [["a;b"], ['1;"2;3"']],
			warnings: [{ line: 2, message: "Bare quote inside an unquoted field kept as text" }],
		},
	],
	[
		'a;b\r\n1;"2;3"',
		{ header: true, delimiter: ";" },
		{ rows: [{ a: "1", b: "2;3" }], warnings: [] },
	],
	[
		'a\tb\r\n1\t"2\t3"',
		{ header: true, delimiter: "," },
		{
			rows: [{ "a\tb": '1\t"2\t3"' }],
			warnings: [{ line: 2, message: "Bare quote inside an unquoted field kept as text" }],
		},
	],
	[
		'a\tb\r\n1\t"2\t3"',
		{ header: false, delimiter: "," },
		{
			rows: [["a\tb"], ['1\t"2\t3"']],
			warnings: [{ line: 2, message: "Bare quote inside an unquoted field kept as text" }],
		},
	],
	[
		"a,b\r\n1,2\r\n,",
		{ header: true, delimiter: "," },
		{
			rows: [
				{ a: "1", b: "2" },
				{ a: "", b: "" },
			],
			warnings: [],
		},
	],
	[
		"a,b\r\n1,2\r\n,",
		{ header: false, delimiter: "," },
		{
			rows: [
				["a", "b"],
				["1", "2"],
				["", ""],
			],
			warnings: [],
		},
	],
	["a,b\r\n1,\r\n", { header: true, delimiter: "," }, { rows: [{ a: "1", b: "" }], warnings: [] }],
	[
		"a,b\r\n1,\r\n",
		{ header: false, delimiter: "," },
		{
			rows: [
				["a", "b"],
				["1", ""],
			],
			warnings: [],
		},
	],
	[
		'a,b,c\r\n1,,""',
		{ header: true, delimiter: "," },
		{ rows: [{ a: "1", b: "", c: "" }], warnings: [] },
	],
	[
		'a,b,c\r\n1,,""',
		{ header: false, delimiter: "," },
		{
			rows: [
				["a", "b", "c"],
				["1", "", ""],
			],
			warnings: [],
		},
	],
	['""\r\n""', { header: true, delimiter: "," }, { rows: [{ "": "" }], warnings: [] }],
	['""\r\n""', { header: false, delimiter: "," }, { rows: [[""], [""]], warnings: [] }],
	[
		" a , b \r\n 1 , 2 ",
		{ header: true, delimiter: "," },
		{ rows: [{ " a ": " 1 ", " b ": " 2 " }], warnings: [] },
	],
	[
		" a , b \r\n 1 , 2 ",
		{ header: false, delimiter: "," },
		{
			rows: [
				[" a ", " b "],
				[" 1 ", " 2 "],
			],
			warnings: [],
		},
	],
	[
		'a,b\r\n"open\r\n\r\nstill',
		{ header: true, delimiter: "," },
		{ error: "Unterminated quoted field at line 2", line: 2 },
	],
	[
		'a,b\r\n"open\r\n\r\nstill',
		{ header: false, delimiter: "," },
		{ error: "Unterminated quoted field at line 2", line: 2 },
	],
	[
		'a,b\n"x\nx"\n"y\ny",z\n1',
		{ header: true, delimiter: "," },
		{ error: "Expected 2 fields, found 1 at line 2", line: 2 },
	],
	[
		'a,b\n"x\nx"\n"y\ny",z\n1',
		{ header: false, delimiter: "," },
		{ error: "Expected 2 fields, found 1 at line 2", line: 2 },
	],
	[
		"a,b\r\n1,2\r\n\r\n",
		{ header: true, delimiter: "," },
		{ rows: [{ a: "1", b: "2" }], warnings: [] },
	],
	[
		"a,b\r\n1,2\r\n\r\n",
		{ header: false, delimiter: "," },
		{
			rows: [
				["a", "b"],
				["1", "2"],
			],
			warnings: [],
		},
	],
	["a\r\n\r\n", { header: true, delimiter: "," }, { rows: [], warnings: [] }],
	["a\r\n\r\n", { header: false, delimiter: "," }, { rows: [["a"]], warnings: [] }],
	[
		"a,a\r\n1",
		{ header: true, delimiter: "," },
		{ error: "Expected 2 fields, found 1 at line 2", line: 2 },
	],
	[
		"a,a\r\n1",
		{ header: false, delimiter: "," },
		{ error: "Expected 2 fields, found 1 at line 2", line: 2 },
	],
	[
		"a,a\r\n1,2,3",
		{ header: true, delimiter: "," },
		{ error: "Expected 2 fields, found 3 at line 2", line: 2 },
	],
	[
		"a,a\r\n1,2,3",
		{ header: false, delimiter: "," },
		{ error: "Expected 2 fields, found 3 at line 2", line: 2 },
	],
	[
		'x\r\n"a""',
		{ header: true, delimiter: "," },
		{ error: "Unterminated quoted field at line 2", line: 2 },
	],
	[
		'x\r\n"a""',
		{ header: false, delimiter: "," },
		{ error: "Unterminated quoted field at line 2", line: 2 },
	],
	['x\r\n"a"""', { header: true, delimiter: "," }, { rows: [{ x: 'a"' }], warnings: [] }],
	['x\r\n"a"""', { header: false, delimiter: "," }, { rows: [["x"], ['a"']], warnings: [] }],
];

/** A cell's source, the cell, writer settings, and what a one-key object and a one-cell array wrote. */
const WRITES: [string, unknown, WriteOptions, unknown, unknown][] = [
	['""', "", {}, "x,y\r\n,z\r\n", '""\r\n'],
	['""', "", { delimiter: ";" }, "x;y\r\n;z\r\n", '""\r\n'],
	['""', "", { delimiter: "\t" }, "x\ty\r\n\tz\r\n", '""\r\n'],
	['""', "", { escapeFormulas: false }, "x,y\r\n,z\r\n", '""\r\n'],
	['"plain"', "plain", {}, "x,y\r\nplain,z\r\n", "plain\r\n"],
	['"plain"', "plain", { delimiter: ";" }, "x;y\r\nplain;z\r\n", "plain\r\n"],
	['"plain"', "plain", { delimiter: "\t" }, "x\ty\r\nplain\tz\r\n", "plain\r\n"],
	['"plain"', "plain", { escapeFormulas: false }, "x,y\r\nplain,z\r\n", "plain\r\n"],
	['" lead"', " lead", {}, 'x,y\r\n" lead",z\r\n', '" lead"\r\n'],
	['" lead"', " lead", { delimiter: ";" }, 'x;y\r\n" lead";z\r\n', '" lead"\r\n'],
	['" lead"', " lead", { delimiter: "\t" }, 'x\ty\r\n" lead"\tz\r\n', '" lead"\r\n'],
	['" lead"', " lead", { escapeFormulas: false }, 'x,y\r\n" lead",z\r\n', '" lead"\r\n'],
	['"trail "', "trail ", {}, 'x,y\r\n"trail ",z\r\n', '"trail "\r\n'],
	['"trail "', "trail ", { delimiter: ";" }, 'x;y\r\n"trail ";z\r\n', '"trail "\r\n'],
	['"trail "', "trail ", { delimiter: "\t" }, 'x\ty\r\n"trail "\tz\r\n', '"trail "\r\n'],
	['"trail "', "trail ", { escapeFormulas: false }, 'x,y\r\n"trail ",z\r\n', '"trail "\r\n'],
	['"a,b"', "a,b", {}, 'x,y\r\n"a,b",z\r\n', '"a,b"\r\n'],
	['"a,b"', "a,b", { delimiter: ";" }, "x;y\r\na,b;z\r\n", "a,b\r\n"],
	['"a,b"', "a,b", { delimiter: "\t" }, "x\ty\r\na,b\tz\r\n", "a,b\r\n"],
	['"a,b"', "a,b", { escapeFormulas: false }, 'x,y\r\n"a,b",z\r\n', '"a,b"\r\n'],
	['"a;b"', "a;b", {}, "x,y\r\na;b,z\r\n", "a;b\r\n"],
	['"a;b"', "a;b", { delimiter: ";" }, 'x;y\r\n"a;b";z\r\n', '"a;b"\r\n'],
	['"a;b"', "a;b", { delimiter: "\t" }, "x\ty\r\na;b\tz\r\n", "a;b\r\n"],
	['"a;b"', "a;b", { escapeFormulas: false }, "x,y\r\na;b,z\r\n", "a;b\r\n"],
	['"a\\tb"', "a\tb", {}, "x,y\r\na\tb,z\r\n", "a\tb\r\n"],
	['"a\\tb"', "a\tb", { delimiter: ";" }, "x;y\r\na\tb;z\r\n", "a\tb\r\n"],
	['"a\\tb"', "a\tb", { delimiter: "\t" }, 'x\ty\r\n"a\tb"\tz\r\n', '"a\tb"\r\n'],
	['"a\\tb"', "a\tb", { escapeFormulas: false }, "x,y\r\na\tb,z\r\n", "a\tb\r\n"],
	['"say \\"hi\\""', 'say "hi"', {}, 'x,y\r\n"say ""hi""",z\r\n', '"say ""hi"""\r\n'],
	[
		'"say \\"hi\\""',
		'say "hi"',
		{ delimiter: ";" },
		'x;y\r\n"say ""hi""";z\r\n',
		'"say ""hi"""\r\n',
	],
	[
		'"say \\"hi\\""',
		'say "hi"',
		{ delimiter: "\t" },
		'x\ty\r\n"say ""hi"""\tz\r\n',
		'"say ""hi"""\r\n',
	],
	[
		'"say \\"hi\\""',
		'say "hi"',
		{ escapeFormulas: false },
		'x,y\r\n"say ""hi""",z\r\n',
		'"say ""hi"""\r\n',
	],
	['"\\"\\""', '""', {}, 'x,y\r\n"""""",z\r\n', '""""""\r\n'],
	['"\\"\\""', '""', { delimiter: ";" }, 'x;y\r\n"""""";z\r\n', '""""""\r\n'],
	['"\\"\\""', '""', { delimiter: "\t" }, 'x\ty\r\n""""""\tz\r\n', '""""""\r\n'],
	['"\\"\\""', '""', { escapeFormulas: false }, 'x,y\r\n"""""",z\r\n', '""""""\r\n'],
	['"l\\nf"', "l\nf", {}, 'x,y\r\n"l\nf",z\r\n', '"l\nf"\r\n'],
	['"l\\nf"', "l\nf", { delimiter: ";" }, 'x;y\r\n"l\nf";z\r\n', '"l\nf"\r\n'],
	['"l\\nf"', "l\nf", { delimiter: "\t" }, 'x\ty\r\n"l\nf"\tz\r\n', '"l\nf"\r\n'],
	['"l\\nf"', "l\nf", { escapeFormulas: false }, 'x,y\r\n"l\nf",z\r\n', '"l\nf"\r\n'],
	['"c\\rr"', "c\rr", {}, 'x,y\r\n"c\rr",z\r\n', '"c\rr"\r\n'],
	['"c\\rr"', "c\rr", { delimiter: ";" }, 'x;y\r\n"c\rr";z\r\n', '"c\rr"\r\n'],
	['"c\\rr"', "c\rr", { delimiter: "\t" }, 'x\ty\r\n"c\rr"\tz\r\n', '"c\rr"\r\n'],
	['"c\\rr"', "c\rr", { escapeFormulas: false }, 'x,y\r\n"c\rr",z\r\n', '"c\rr"\r\n'],
	['"cr\\r\\nlf"', "cr\r\nlf", {}, 'x,y\r\n"cr\r\nlf",z\r\n', '"cr\r\nlf"\r\n'],
	['"cr\\r\\nlf"', "cr\r\nlf", { delimiter: ";" }, 'x;y\r\n"cr\r\nlf";z\r\n', '"cr\r\nlf"\r\n'],
	['"cr\\r\\nlf"', "cr\r\nlf", { delimiter: "\t" }, 'x\ty\r\n"cr\r\nlf"\tz\r\n', '"cr\r\nlf"\r\n'],
	[
		'"cr\\r\\nlf"',
		"cr\r\nlf",
		{ escapeFormulas: false },
		'x,y\r\n"cr\r\nlf",z\r\n',
		'"cr\r\nlf"\r\n',
	],
	['"=1+1"', "=1+1", {}, "x,y\r\n'=1+1,z\r\n", "'=1+1\r\n"],
	['"=1+1"', "=1+1", { delimiter: ";" }, "x;y\r\n'=1+1;z\r\n", "'=1+1\r\n"],
	['"=1+1"', "=1+1", { delimiter: "\t" }, "x\ty\r\n'=1+1\tz\r\n", "'=1+1\r\n"],
	['"=1+1"', "=1+1", { escapeFormulas: false }, "x,y\r\n=1+1,z\r\n", "=1+1\r\n"],
	['"+1"', "+1", {}, "x,y\r\n'+1,z\r\n", "'+1\r\n"],
	['"+1"', "+1", { delimiter: ";" }, "x;y\r\n'+1;z\r\n", "'+1\r\n"],
	['"+1"', "+1", { delimiter: "\t" }, "x\ty\r\n'+1\tz\r\n", "'+1\r\n"],
	['"+1"', "+1", { escapeFormulas: false }, "x,y\r\n+1,z\r\n", "+1\r\n"],
	['"-5"', "-5", {}, "x,y\r\n'-5,z\r\n", "'-5\r\n"],
	['"-5"', "-5", { delimiter: ";" }, "x;y\r\n'-5;z\r\n", "'-5\r\n"],
	['"-5"', "-5", { delimiter: "\t" }, "x\ty\r\n'-5\tz\r\n", "'-5\r\n"],
	['"-5"', "-5", { escapeFormulas: false }, "x,y\r\n-5,z\r\n", "-5\r\n"],
	['"@sum"', "@sum", {}, "x,y\r\n'@sum,z\r\n", "'@sum\r\n"],
	['"@sum"', "@sum", { delimiter: ";" }, "x;y\r\n'@sum;z\r\n", "'@sum\r\n"],
	['"@sum"', "@sum", { delimiter: "\t" }, "x\ty\r\n'@sum\tz\r\n", "'@sum\r\n"],
	['"@sum"', "@sum", { escapeFormulas: false }, "x,y\r\n@sum,z\r\n", "@sum\r\n"],
	['"\\tx"', "\tx", {}, "x,y\r\n'\tx,z\r\n", "'\tx\r\n"],
	['"\\tx"', "\tx", { delimiter: ";" }, "x;y\r\n'\tx;z\r\n", "'\tx\r\n"],
	['"\\tx"', "\tx", { delimiter: "\t" }, 'x\ty\r\n"\'\tx"\tz\r\n', '"\'\tx"\r\n'],
	['"\\tx"', "\tx", { escapeFormulas: false }, "x,y\r\n\tx,z\r\n", "\tx\r\n"],
	['"\\rx"', "\rx", {}, 'x,y\r\n"\'\rx",z\r\n', '"\'\rx"\r\n'],
	['"\\rx"', "\rx", { delimiter: ";" }, 'x;y\r\n"\'\rx";z\r\n', '"\'\rx"\r\n'],
	['"\\rx"', "\rx", { delimiter: "\t" }, 'x\ty\r\n"\'\rx"\tz\r\n', '"\'\rx"\r\n'],
	['"\\rx"', "\rx", { escapeFormulas: false }, 'x,y\r\n"\rx",z\r\n', '"\rx"\r\n'],
	['"= spaced "', "= spaced ", {}, 'x,y\r\n"\'= spaced ",z\r\n', '"\'= spaced "\r\n'],
	[
		'"= spaced "',
		"= spaced ",
		{ delimiter: ";" },
		'x;y\r\n"\'= spaced ";z\r\n',
		'"\'= spaced "\r\n',
	],
	[
		'"= spaced "',
		"= spaced ",
		{ delimiter: "\t" },
		'x\ty\r\n"\'= spaced "\tz\r\n',
		'"\'= spaced "\r\n',
	],
	[
		'"= spaced "',
		"= spaced ",
		{ escapeFormulas: false },
		'x,y\r\n"= spaced ",z\r\n',
		'"= spaced "\r\n',
	],
	['"\'"', "'", {}, "x,y\r\n',z\r\n", "'\r\n"],
	['"\'"', "'", { delimiter: ";" }, "x;y\r\n';z\r\n", "'\r\n"],
	['"\'"', "'", { delimiter: "\t" }, "x\ty\r\n'\tz\r\n", "'\r\n"],
	['"\'"', "'", { escapeFormulas: false }, "x,y\r\n',z\r\n", "'\r\n"],
	['"\u00e9 \u00fc \u65e5\u672c"', "é ü 日本", {}, "x,y\r\né ü 日本,z\r\n", "é ü 日本\r\n"],
	[
		'"\u00e9 \u00fc \u65e5\u672c"',
		"é ü 日本",
		{ delimiter: ";" },
		"x;y\r\né ü 日本;z\r\n",
		"é ü 日本\r\n",
	],
	[
		'"\u00e9 \u00fc \u65e5\u672c"',
		"é ü 日本",
		{ delimiter: "\t" },
		"x\ty\r\né ü 日本\tz\r\n",
		"é ü 日本\r\n",
	],
	[
		'"\u00e9 \u00fc \u65e5\u672c"',
		"é ü 日本",
		{ escapeFormulas: false },
		"x,y\r\né ü 日本,z\r\n",
		"é ü 日本\r\n",
	],
	["0", 0, {}, "x,y\r\n0,z\r\n", "0\r\n"],
	["0", 0, { delimiter: ";" }, "x;y\r\n0;z\r\n", "0\r\n"],
	["0", 0, { delimiter: "\t" }, "x\ty\r\n0\tz\r\n", "0\r\n"],
	["0", 0, { escapeFormulas: false }, "x,y\r\n0,z\r\n", "0\r\n"],
	["-1.5", -1.5, {}, "x,y\r\n-1.5,z\r\n", "-1.5\r\n"],
	["-1.5", -1.5, { delimiter: ";" }, "x;y\r\n-1.5;z\r\n", "-1.5\r\n"],
	["-1.5", -1.5, { delimiter: "\t" }, "x\ty\r\n-1.5\tz\r\n", "-1.5\r\n"],
	["-1.5", -1.5, { escapeFormulas: false }, "x,y\r\n-1.5,z\r\n", "-1.5\r\n"],
	["1e21", 1e21, {}, "x,y\r\n1e+21,z\r\n", "1e+21\r\n"],
	["1e21", 1e21, { delimiter: ";" }, "x;y\r\n1e+21;z\r\n", "1e+21\r\n"],
	["1e21", 1e21, { delimiter: "\t" }, "x\ty\r\n1e+21\tz\r\n", "1e+21\r\n"],
	["1e21", 1e21, { escapeFormulas: false }, "x,y\r\n1e+21,z\r\n", "1e+21\r\n"],
	["-0", -0, {}, "x,y\r\n0,z\r\n", "0\r\n"],
	["-0", -0, { delimiter: ";" }, "x;y\r\n0;z\r\n", "0\r\n"],
	["-0", -0, { delimiter: "\t" }, "x\ty\r\n0\tz\r\n", "0\r\n"],
	["-0", -0, { escapeFormulas: false }, "x,y\r\n0,z\r\n", "0\r\n"],
	["12n", 12n, {}, "x,y\r\n12,z\r\n", "12\r\n"],
	["12n", 12n, { delimiter: ";" }, "x;y\r\n12;z\r\n", "12\r\n"],
	["12n", 12n, { delimiter: "\t" }, "x\ty\r\n12\tz\r\n", "12\r\n"],
	["12n", 12n, { escapeFormulas: false }, "x,y\r\n12,z\r\n", "12\r\n"],
	["true", true, {}, "x,y\r\ntrue,z\r\n", "true\r\n"],
	["true", true, { delimiter: ";" }, "x;y\r\ntrue;z\r\n", "true\r\n"],
	["true", true, { delimiter: "\t" }, "x\ty\r\ntrue\tz\r\n", "true\r\n"],
	["true", true, { escapeFormulas: false }, "x,y\r\ntrue,z\r\n", "true\r\n"],
	["false", false, {}, "x,y\r\nfalse,z\r\n", "false\r\n"],
	["false", false, { delimiter: ";" }, "x;y\r\nfalse;z\r\n", "false\r\n"],
	["false", false, { delimiter: "\t" }, "x\ty\r\nfalse\tz\r\n", "false\r\n"],
	["false", false, { escapeFormulas: false }, "x,y\r\nfalse,z\r\n", "false\r\n"],
	["null", null, {}, "x,y\r\n,z\r\n", '""\r\n'],
	["null", null, { delimiter: ";" }, "x;y\r\n;z\r\n", '""\r\n'],
	["null", null, { delimiter: "\t" }, "x\ty\r\n\tz\r\n", '""\r\n'],
	["null", null, { escapeFormulas: false }, "x,y\r\n,z\r\n", '""\r\n'],
	["undefined", undefined, {}, "x,y\r\n,z\r\n", '""\r\n'],
	["undefined", undefined, { delimiter: ";" }, "x;y\r\n;z\r\n", '""\r\n'],
	["undefined", undefined, { delimiter: "\t" }, "x\ty\r\n\tz\r\n", '""\r\n'],
	["undefined", undefined, { escapeFormulas: false }, "x,y\r\n,z\r\n", '""\r\n'],
	[
		'new Date("2026-10-12T09:30:00Z")',
		new Date("2026-10-12T09:30:00Z"),
		{},
		"x,y\r\n2026-10-12T09:30:00.000Z,z\r\n",
		"2026-10-12T09:30:00.000Z\r\n",
	],
	[
		'new Date("2026-10-12T09:30:00Z")',
		new Date("2026-10-12T09:30:00Z"),
		{ delimiter: ";" },
		"x;y\r\n2026-10-12T09:30:00.000Z;z\r\n",
		"2026-10-12T09:30:00.000Z\r\n",
	],
	[
		'new Date("2026-10-12T09:30:00Z")',
		new Date("2026-10-12T09:30:00Z"),
		{ delimiter: "\t" },
		"x\ty\r\n2026-10-12T09:30:00.000Z\tz\r\n",
		"2026-10-12T09:30:00.000Z\r\n",
	],
	[
		'new Date("2026-10-12T09:30:00Z")',
		new Date("2026-10-12T09:30:00Z"),
		{ escapeFormulas: false },
		"x,y\r\n2026-10-12T09:30:00.000Z,z\r\n",
		"2026-10-12T09:30:00.000Z\r\n",
	],
	[
		"Number.NaN",
		Number.NaN,
		{},
		{ error: "Cannot write NaN at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write NaN at row 0, column 0", row: 0, column: "0" },
	],
	[
		"Number.NaN",
		Number.NaN,
		{ delimiter: ";" },
		{ error: "Cannot write NaN at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write NaN at row 0, column 0", row: 0, column: "0" },
	],
	[
		"Number.NaN",
		Number.NaN,
		{ delimiter: "\t" },
		{ error: "Cannot write NaN at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write NaN at row 0, column 0", row: 0, column: "0" },
	],
	[
		"Number.NaN",
		Number.NaN,
		{ escapeFormulas: false },
		{ error: "Cannot write NaN at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write NaN at row 0, column 0", row: 0, column: "0" },
	],
	[
		"Number.POSITIVE_INFINITY",
		Number.POSITIVE_INFINITY,
		{},
		{ error: "Cannot write Infinity at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write Infinity at row 0, column 0", row: 0, column: "0" },
	],
	[
		"Number.POSITIVE_INFINITY",
		Number.POSITIVE_INFINITY,
		{ delimiter: ";" },
		{ error: "Cannot write Infinity at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write Infinity at row 0, column 0", row: 0, column: "0" },
	],
	[
		"Number.POSITIVE_INFINITY",
		Number.POSITIVE_INFINITY,
		{ delimiter: "\t" },
		{ error: "Cannot write Infinity at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write Infinity at row 0, column 0", row: 0, column: "0" },
	],
	[
		"Number.POSITIVE_INFINITY",
		Number.POSITIVE_INFINITY,
		{ escapeFormulas: false },
		{ error: "Cannot write Infinity at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write Infinity at row 0, column 0", row: 0, column: "0" },
	],
	[
		'new Date("x")',
		new Date("x"),
		{},
		{ error: "Cannot write an invalid Date at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write an invalid Date at row 0, column 0", row: 0, column: "0" },
	],
	[
		'new Date("x")',
		new Date("x"),
		{ delimiter: ";" },
		{ error: "Cannot write an invalid Date at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write an invalid Date at row 0, column 0", row: 0, column: "0" },
	],
	[
		'new Date("x")',
		new Date("x"),
		{ delimiter: "\t" },
		{ error: "Cannot write an invalid Date at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write an invalid Date at row 0, column 0", row: 0, column: "0" },
	],
	[
		'new Date("x")',
		new Date("x"),
		{ escapeFormulas: false },
		{ error: "Cannot write an invalid Date at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write an invalid Date at row 0, column 0", row: 0, column: "0" },
	],
	[
		"{}",
		{},
		{},
		{ error: "Cannot write an object at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write an object at row 0, column 0", row: 0, column: "0" },
	],
	[
		"{}",
		{},
		{ delimiter: ";" },
		{ error: "Cannot write an object at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write an object at row 0, column 0", row: 0, column: "0" },
	],
	[
		"{}",
		{},
		{ delimiter: "\t" },
		{ error: "Cannot write an object at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write an object at row 0, column 0", row: 0, column: "0" },
	],
	[
		"{}",
		{},
		{ escapeFormulas: false },
		{ error: "Cannot write an object at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write an object at row 0, column 0", row: 0, column: "0" },
	],
	[
		"[1]",
		[1],
		{},
		{ error: "Cannot write an array at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write an array at row 0, column 0", row: 0, column: "0" },
	],
	[
		"[1]",
		[1],
		{ delimiter: ";" },
		{ error: "Cannot write an array at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write an array at row 0, column 0", row: 0, column: "0" },
	],
	[
		"[1]",
		[1],
		{ delimiter: "\t" },
		{ error: "Cannot write an array at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write an array at row 0, column 0", row: 0, column: "0" },
	],
	[
		"[1]",
		[1],
		{ escapeFormulas: false },
		{ error: "Cannot write an array at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write an array at row 0, column 0", row: 0, column: "0" },
	],
	[
		"Symbol.iterator",
		Symbol.iterator,
		{},
		{ error: "Cannot write a symbol at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write a symbol at row 0, column 0", row: 0, column: "0" },
	],
	[
		"Symbol.iterator",
		Symbol.iterator,
		{ delimiter: ";" },
		{ error: "Cannot write a symbol at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write a symbol at row 0, column 0", row: 0, column: "0" },
	],
	[
		"Symbol.iterator",
		Symbol.iterator,
		{ delimiter: "\t" },
		{ error: "Cannot write a symbol at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write a symbol at row 0, column 0", row: 0, column: "0" },
	],
	[
		"Symbol.iterator",
		Symbol.iterator,
		{ escapeFormulas: false },
		{ error: "Cannot write a symbol at row 0, column x", row: 0, column: "x" },
		{ error: "Cannot write a symbol at row 0, column 0", row: 0, column: "0" },
	],
];

/**
 * The outcome of a read in the shape the tables record.
 *
 * @param source - CSV text
 * @param options - Reader settings
 * @returns The parsed data, or the failure's message and line
 */
function readOutcome(source: string, options: ParseOptions): unknown {
	let result: Result<Parsed<unknown>, CSVParseError> = options.header === false
		? parse(source, { ...options, header: false })
		: parse(source, { ...options, header: true });
	if (isFailure(result)) return { error: result.error.message, line: result.error.line };
	return result.data;
}

/**
 * The outcome of a write in the shape the tables record.
 *
 * @param result - What `stringify` returned
 * @returns The text, or the failure's message, row and column
 */
function writeOutcome(result: Result<string, CSVStringifyError>): unknown {
	if (!isFailure(result)) return result.data;
	return {
		error: result.error.message,
		row: result.error.row ?? null,
		column: result.error.column ?? null,
	};
}

describe("pinned reads", () => {
	test.each(READS)("%j with %j", (source, options, expected) => {
		expect(readOutcome(source, options)).toEqual(expected);
	});
});

describe("pinned writes", () => {
	test.each(WRITES)("writes %s", (_source, cell, options, object, array) => {
		expect(writeOutcome(stringify([{ x: cell as Cell, y: "z" }], options))).toEqual(object);
		expect(writeOutcome(stringify([[cell as Cell]], options))).toEqual(array);
	});
});
