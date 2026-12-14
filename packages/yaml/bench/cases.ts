/**
 * Every case the YAML benchmarks time: parsing front matter, a CI config and a large API
 * description, and writing the same three values back, against yaml and js-yaml.
 * `bun run bench:images` reads this list, so the README times exactly these calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";
import { load, dump, CORE_SCHEMA } from "js-yaml";
import YAML from "yaml";

import type { BenchCase, Suite } from "../../../scripts/bench-images/suite.js";

import { defineCase } from "../../../scripts/bench-images/suite.js";
import { parse, stringify } from "../src/index.js";

/** A blog post's front matter, the block a Markdown pipeline reads once per file. */
const FRONT_MATTER = `title: Building a YAML parser that stays out of the way
slug: yaml-parser
date: 2026-08-02
draft: false
tags: [remix, workers, "parsing & tooling"]
authors:
  - name: Sergio Xalambrí
    url: https://sergiodxa.com
description: >-
  How a line-oriented parser reads the YAML people actually write,
  and why it skips the parts they never do.
readingTime: 7
`;

/** A CI workflow, the size of a config file a tool reads at startup. */
const CONFIG = `# Runs the checks and tests on every push
name: CI
on:
  push:
    branches: [main]
  pull_request:
    types: [opened, synchronize, reopened]

concurrency:
  group: ci-\${{ github.ref }}
  cancel-in-progress: true

env:
  NODE_VERSION: "26"
  BUN_VERSION: 1.4.5
  FORCE_COLOR: 1

jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0
      - uses: oven-sh/setup-bun@v2
        with:
          bun-version: \${{ env.BUN_VERSION }}
      - name: Install
        run: bun install --frozen-lockfile
      - name: Check
        run: bun check # format, lint and types
  test:
    needs: check
    runs-on: \${{ matrix.os }}
    strategy:
      fail-fast: false
      matrix:
        os: [ubuntu-latest, macos-latest, windows-latest]
        workspace:
          - packages/yaml
          - packages/markdown
          - apps/blog
    steps:
      - uses: actions/checkout@v5
      - uses: oven-sh/setup-bun@v2
      - name: Test
        run: |
          bun install --frozen-lockfile
          bun run test "$PWD/\${{ matrix.workspace }}/"
      - name: Upload coverage
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: 'coverage-\${{ matrix.os }}'
          path: coverage/
          retention-days: 7
`;

/** The HTTP methods each generated path offers, in the order they are written. */
const METHODS = ["get", "post", "put", "delete"];

/** One path of the large API description, varied by `index` so no two entries repeat. */
function pathEntry(index: number): string {
	let resource = `resource${index}`;
	let operations = METHODS.slice(0, 1 + (index % METHODS.length)).map(
		(method) => `    ${method}:
      operationId: ${method}${resource[0]?.toUpperCase()}${resource.slice(1)}
      summary: ${method === "get" ? "Read" : "Change"} a ${resource} by its id
      description: |
        Answers the ${resource} with the given id, or 404 when none exists.
        Rate limited to ${100 + index} requests a minute.
      tags: [${resource}, v${1 + (index % 3)}]
      deprecated: ${index % 7 === 0}
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: string, format: uuid }
        - name: "x-request-id"
          in: header
          required: false
          schema:
            type: string
      responses:
        "200":
          description: The ${resource}
          content:
            application/json:
              schema:
                $ref: "#/components/schemas/${resource}"
        "404":
          description: 'No ${resource} has that id'
        "429":
          description: Too many requests # retry after the header's seconds
`,
	);
	return `  /v1/${resource}s/{id}:\n${operations.join("")}`;
}

/** One schema of the large API description. */
function schemaEntry(index: number): string {
	return `    resource${index}:
      type: object
      required: [id, name, createdAt]
      properties:
        id:
          type: string
          format: uuid
        name:
          type: string
          maxLength: ${32 + index}
        score:
          type: number
          minimum: -1.5
          maximum: 1e3
        createdAt:
          type: string
          format: date-time
          example: 2026-08-02T12:00:00Z
`;
}

/** An OpenAPI description with 200 paths and schemas, about 530 KB of YAML. */
function largeDocument(): string {
	let paths = Array.from({ length: 200 }, (_, index) => pathEntry(index)).join("");
	let schemas = Array.from({ length: 200 }, (_, index) => schemaEntry(index)).join("");
	return `openapi: 3.1.0
info:
  title: Generated API
  version: 2026.12.14
  description: >
    A description long enough to time the parser on the documents an API
    gateway or a docs generator loads.
servers:
  - url: https://api.example.com
    description: Production
paths:
${paths}components:
  schemas:
${schemas}`;
}

/** Calls `work` on `input` `times` times, answering the last result so the work stays observable. */
function repeat<Input>(work: (input: Input) => unknown, times: number) {
	return (input: Input) => {
		let last: unknown;
		for (let index = 0; index < times; index++) last = work(input);
		return last;
	};
}

/** Parses with this package, throwing a failure so a disqualified run is never timed. */
function parseSdxc(source: string): unknown {
	let result = parse(source);
	if (isFailure(result)) throw result.error;
	return result.data;
}

/** Writes with this package, throwing a failure so a disqualified run is never timed. */
function stringifySdxc(value: unknown): string {
	let result = stringify(value);
	if (isFailure(result)) throw result.error;
	return result.data;
}

/** js-yaml reading by the YAML 1.2 core schema, the schema this package and yaml resolve by. */
function parseJsYaml(source: string): unknown {
	return load(source, { schema: CORE_SCHEMA });
}

/** js-yaml writing by the core schema. */
function stringifyJsYaml(value: unknown): string {
	return dump(value, { schema: CORE_SCHEMA });
}

/** Parsing `source` `times` times with each library. */
function parseCase(name: string, source: () => string, times: number): BenchCase {
	return defineCase({
		name,
		input: source,
		libraries: [
			{ name: "@sdxc/yaml", run: repeat(parseSdxc, times) },
			{ name: "yaml", package: "yaml", run: repeat((text: string) => YAML.parse(text), times) },
			{ name: "js-yaml", package: "js-yaml", run: repeat(parseJsYaml, times) },
		],
	});
}

/** Writing the value `source` describes `times` times with each library. */
function stringifyCase(name: string, source: () => string, times: number): BenchCase {
	return defineCase({
		name,
		input: () => parseSdxc(source()),
		libraries: [
			{ name: "@sdxc/yaml", run: repeat(stringifySdxc, times) },
			{
				name: "yaml",
				package: "yaml",
				run: repeat((value: unknown) => YAML.stringify(value), times),
			},
			{ name: "js-yaml", package: "js-yaml", run: repeat(stringifyJsYaml, times) },
		],
	});
}

/**
 * Whether two parsed documents hold the same values with their keys in the same order, which
 * JSON text captures for documents with no non-finite numbers, as every input here is.
 */
function sameValue(left: unknown, right: unknown): boolean {
	return JSON.stringify(left) === JSON.stringify(right);
}

/**
 * Holds a parse to the same value as this package's, and a write to text that reads back as the
 * same value, since each writer picks its own quoting and folding.
 */
function verify(output: unknown, reference: unknown): string | undefined {
	if (typeof output === "string" && typeof reference === "string") {
		return sameValue(parseSdxc(output), parseSdxc(reference))
			? undefined
			: "reads back differently";
	}
	return sameValue(output, reference) ? undefined : "different value";
}

/** Parsing and writing three sizes of document, one table per runtime. */
export const SUITE: Suite = {
	layout: "tables",
	verify,
	cases: [
		parseCase("parse front matter ×1,000", () => FRONT_MATTER, 1_000),
		parseCase("parse CI config ×100", () => CONFIG, 100),
		parseCase("parse 530 KB OpenAPI document", largeDocument, 1),
		stringifyCase("stringify front matter ×1,000", () => FRONT_MATTER, 1_000),
		stringifyCase("stringify CI config ×100", () => CONFIG, 100),
		stringifyCase("stringify 530 KB OpenAPI document", largeDocument, 1),
	],
};
