/**
 * The stubs the blueprint benchmarks render, and the same templates in each rival's syntax.
 * Every rival's text is derived from the stub, so all of them describe one output, and the
 * suite's `verify` checks that they write it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A controller that saves a submission: mostly text, a flag, and the name in every case. */
export const CONTROLLER = `/**
 * The {{name | kebab}} form: the page that shows it and the action that receives it.
 */

import { createController } from "remix/router";
import { redirect } from "remix/response/redirect";

import { {{name | pascal}} } from "~/app/models/{{name | kebab}}";
{{#if audited}}
import { audit } from "~/app/services/audit";
{{/if}}
import { {{name | camel}}Validator } from "~/app/http/validators/{{name | kebab}}";
import routes from "~/routes/web";

export default createController(routes.{{name | camel}}, {
	actions: {
		/** Shows the form, empty. */
		async index(ctx) {
			let records = await {{name | pascal}}.list(ctx.db);
			return ctx.render(<{{name | pascal}}Page records={records} values={ctx.values} />);
		},
		/** Saves a valid submission and returns to the list. */
		async action(ctx) {
			let input = {{name | camel}}Validator.parse(await ctx.request.formData());
			let record = await {{name | pascal}}.create(ctx.db, input);
{{#if audited}}
			await audit(ctx, "{{name | snake}}.created", record.id);
{{/if}}
			return redirect(routes.{{name | camel}}.index.href());
		},
	},
});
`;

/** A model with a line per field in three places: the loop-heavy stub. */
export const MODEL = `import { column, table } from "remix/data-table";

/** The name of the {{name | kebab}} table. */
export const {{name | snake | upper}}_TABLE = "{{name | snake}}";

export interface {{name | pascal}}Row {
{{#each fields}}
	{{item | camel}}: string;
{{/each}}
}

export const {{name | camel}}Table = table({
	name: {{name | snake | upper}}_TABLE,
	columns: {
{{#each fields}}
		{{item | snake}}: column.text(),
{{/each}}
	},
});

export const {{name | snake | upper}}_LABELS = {
{{#each fields}}
	{{item | camel}}: "{{item | kebab}}",
{{/each}}
};
`;

/** A validator with a line per field. */
export const VALIDATOR = `import * as s from "remix/data-schema";

/** What a {{name | kebab}} submission holds. */
export const {{name | camel}}Validator = s.object({
{{#each fields}}
	{{item | camel}}: s.string(),
{{/each}}
});
`;

/** A test file, text with a few names. */
export const TEST = `import { describe, expect, test } from "vitest";

import { {{name | pascal}} } from "~/app/models/{{name | kebab}}";

describe("{{name | pascal}}", () => {
	test("lists every {{name | kebab}}", async () => {
		expect(await {{name | pascal}}.list(db)).toEqual([]);
	});
});
`;

/** The files of one generator: the path each stub writes, in the stub syntax, and its body. */
export const FILES = [
	{ name: "controller", to: "app/http/controllers/{{name | kebab}}.tsx", body: CONTROLLER },
	{ name: "model", to: "app/models/{{name | kebab}}.ts", body: MODEL },
	{ name: "validator", to: "app/http/validators/{{name | kebab}}.ts", body: VALIDATOR },
	{ name: "test", to: "app/models/{{name | kebab}}.test.ts", body: TEST },
] as const;

/** What every stub reads. */
export interface Values {
	[name: string]: string | boolean | readonly string[];
	name: string;
	audited: boolean;
	fields: readonly string[];
}

/** The values of a run whose records have `fields` fields. */
export function valuesOf(fields: number): Values {
	let names = Array.from({ length: fields }, (_, index) => {
		let letter = (offset: number) => String.fromCharCode(97 + offset);
		return `${FIELD_NAMES[index % 8]}-${letter(Math.floor(index / 26))}${letter(index % 26)}`;
	});
	return {
		name: "billing-profile",
		audited: true,
		fields: JSON.parse(JSON.stringify(names)) as string[],
	};
}

/** Field names of one to three words, as records have. */
const FIELD_NAMES = [
	"title",
	"first-name",
	"last-name",
	"billing-street-address",
	"email",
	"created-at",
	"is-verified",
	"tax-id",
];

/** How one rival writes each piece of a stub. */
interface Syntax {
	/** A value through `filters`; `item` names the current list item. */
	value(name: string, filters: string[]): string;
	open(kind: "if" | "each", name: string): string;
	close(kind: "if" | "each"): string;
	/**
	 * Keeps a block tag on a line of its own, for an engine that removes that line itself; the
	 * others get the tag joined to the next line, so they write the same text.
	 */
	ownLine?: boolean;
}

/** `stub` written in another engine's syntax. */
function translate(stub: string, syntax: Syntax): string {
	let end = syntax.ownLine ? "\n" : "";
	return stub
		.replaceAll(
			/\{\{#(if|each) (\w+)\}\}\n/g,
			(_, kind: "if" | "each", name: string) => syntax.open(kind, name) + end,
		)
		.replaceAll(/\{\{\/(if|each)\}\}\n/g, (_, kind: "if" | "each") => syntax.close(kind) + end)
		.replaceAll(/\{\{(\w+)((?: \| \w+)+)\}\}/g, (_, name: string, filters: string) =>
			syntax.value(name, filters.split(" | ").slice(1)),
		);
}

/** The name `change-case` and the rivals built on it give a stub's filters. */
function changeCase(filters: string[]): string {
	let [first = ""] = filters;
	return filters.length > 1 ? "constant" : first;
}

/** The stub as a plop template, with the helpers plop registers. */
export function toPlop(stub: string): string {
	return translate(stub, {
		value: (name, filters) => `{{${changeCase(filters)}Case ${name === "item" ? "this" : name}}}`,
		open: (kind, name) => `{{#${kind} ${name}}}`,
		close: (kind) => `{{/${kind}}}`,
		ownLine: true,
	});
}

/** The stub as a Handlebars template whose helpers are this package's filters. */
export function toHandlebars(stub: string): string {
	return translate(stub, {
		value(name, filters) {
			let call = name === "item" ? "this" : name;
			for (let [index, filter] of filters.entries()) {
				call = index === 0 ? `${filter} ${call}` : `${filter} (${call})`;
			}
			return `{{${call}}}`;
		},
		open: (kind, name) => `{{#${kind} ${name}}}`,
		close: (kind) => `{{/${kind}}}`,
		ownLine: true,
	});
}

/** The stub as a scaffdog template, with the helpers scaffdog defines. */
export function toScaffdog(stub: string): string {
	return translate(stub, {
		value: (name, filters) => `{{ ${name} | ${changeCase(filters)} }}`,
		open: (kind, name) => (kind === "if" ? `{{ if ${name} }}` : `{{ for item in ${name} }}`),
		close: () => "{{ end }}",
	});
}

/** The stub as an EJS template calling this package's filters, in scope as `f`. */
export function toEJS(stub: string): string {
	return ejs(stub, (name, filters) =>
		filters.reduce((call, filter) => `f.${filter}(${call})`, name),
	);
}

/** The stub as a hygen template, with the `change-case` helpers hygen puts in scope. */
export function toHygen(stub: string): string {
	return ejs(stub, (name, filters) => `h.changeCase.${changeCase(filters)}(${name})`);
}

/** The stub as an EJS template, writing each filtered value as `value` does. */
function ejs(stub: string, value: Syntax["value"]): string {
	return translate(stub, {
		value: (name, filters) => `<%- ${value(name, filters)} %>`,
		open: (kind, name) =>
			kind === "if" ? `<% if (${name}) { %>` : `<% for (let item of ${name}) { %>`,
		close: () => "<% } %>",
	});
}
