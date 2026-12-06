/**
 * The SQLite SQL the data-table adapter runs: every `remix/data-table` operation compiled to
 * one statement with `?` placeholders, plus the column codecs for what SQLite stores
 * differently from the model (`c.json()` as text, `c.boolean()` as 0 or 1).
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DataManipulationOperation, Predicate, SqlStatement } from "remix/data-table";

import { getTableColumnDefinitions, getTableName, getTablePrimaryKey } from "remix/data-table";
import {
	collectColumns,
	compileOrderByDirection,
	normalizeJoinType,
	quotePath as quoteDottedPath,
} from "remix/data-table/sql-helpers";

/** A select's join clause. */
type JoinClause = Extract<DataManipulationOperation, { kind: "select" }>["joins"][number];

/** The table an operation targets. */
type OperationTable = Extract<DataManipulationOperation, { kind: "select" }>["table"];

/** The operations that write rows and may carry a `returning` list. */
type WriteOperation = Extract<
	DataManipulationOperation,
	{ kind: "insert" | "insertMany" | "update" | "delete" | "upsert" }
>;

/** The values a statement binds, pushed in the order its text reads them. */
interface CompileContext {
	values: unknown[];
}

/** `name` as a double-quoted SQLite identifier. */
export function quoteIdentifier(name: string): string {
	return `"${name.replaceAll('"', '""')}"`;
}

/** A dotted column path quoted segment by segment, keeping `*`. */
function quotePath(path: string): string {
	return quoteDottedPath(path, quoteIdentifier);
}

/** Binds `value` and answers its placeholder. */
function push(context: CompileContext, value: unknown): string {
	context.values.push(value);
	return "?";
}

/** Whether `operation` writes rows. */
export function isWrite(operation: DataManipulationOperation): operation is WriteOperation {
	return (
		operation.kind === "insert" ||
		operation.kind === "insertMany" ||
		operation.kind === "update" ||
		operation.kind === "delete" ||
		operation.kind === "upsert"
	);
}

/**
 * `operation` as one SQLite statement. A count or exists counts the rows of the filtered,
 * grouped query, so `having` and `groupBy` narrow it the way they narrow a select.
 */
export function compile(operation: DataManipulationOperation): SqlStatement {
	if (operation.kind === "raw") {
		return { text: operation.sql.text, values: [...operation.sql.values] };
	}
	let context: CompileContext = { values: [] };
	switch (operation.kind) {
		case "select":
			return {
				text:
					`select ${operation.distinct ? "distinct " : ""}${selection(operation.select)}` +
					from(operation.table, operation.joins, context) +
					where("where", operation.where, context) +
					groupBy(operation.groupBy) +
					where("having", operation.having, context) +
					orderBy(operation.orderBy) +
					(operation.limit === undefined ? "" : ` limit ${push(context, operation.limit)}`) +
					(operation.offset === undefined ? "" : ` offset ${push(context, operation.offset)}`),
				values: context.values,
			};
		case "count":
		case "exists":
			return {
				text:
					'select count(*) as "count" from (select 1' +
					from(operation.table, operation.joins, context) +
					where("where", operation.where, context) +
					groupBy(operation.groupBy) +
					where("having", operation.having, context) +
					') as "__dt_count"',
				values: context.values,
			};
		case "insert":
			return insert(operation.table, [operation.values], operation.returning, context);
		case "insertMany":
			return insert(operation.table, operation.values, operation.returning, context);
		case "update":
			return {
				text:
					`update ${quotePath(getTableName(operation.table))} set ` +
					assignments(operation.changes, context) +
					where("where", operation.where, context) +
					returning(operation.returning),
				values: context.values,
			};
		case "delete":
			return {
				text:
					`delete from ${quotePath(getTableName(operation.table))}` +
					where("where", operation.where, context) +
					returning(operation.returning),
				values: context.values,
			};
		case "upsert":
			return upsert(operation, context);
	}
}

/** The select list: every column, or each one under its alias. */
function selection(select: Extract<DataManipulationOperation, { kind: "select" }>["select"]) {
	if (select === "*") return "*";
	return select
		.map((field) => `${quotePath(field.column)} as ${quoteIdentifier(field.alias)}`)
		.join(", ");
}

/** An insert of `rows`, filling a column a row leaves out with `null`. */
function insert(
	table: OperationTable,
	rows: Record<string, unknown>[],
	returned: "*" | string[] | undefined,
	context: CompileContext,
): SqlStatement {
	let target = quotePath(getTableName(table));
	let columns = collectColumns(rows);
	if (columns.length === 0) {
		return { text: `insert into ${target} default values${returning(returned)}`, values: [] };
	}
	let tuples = rows.map(
		(row) =>
			`(${columns.map((column) => push(context, Object.hasOwn(row, column) ? row[column] : null)).join(", ")})`,
	);
	return {
		text:
			`insert into ${target} (${columns.map(quotePath).join(", ")}) values ` +
			tuples.join(", ") +
			returning(returned),
		values: context.values,
	};
}

/**
 * `insert … on conflict`, on the primary key unless the operation names a target. With no
 * columns to update the conflicting row stays as it is.
 */
function upsert(
	operation: Extract<DataManipulationOperation, { kind: "upsert" }>,
	context: CompileContext,
): SqlStatement {
	let columns = Object.keys(operation.values);
	let target = operation.conflictTarget ?? [...getTablePrimaryKey(operation.table)];
	let inserted = columns.map((column) => push(context, operation.values[column])).join(", ");
	let changes = operation.update ?? operation.values;
	let action =
		Object.keys(changes).length === 0
			? "do nothing"
			: `do update set ${assignments(changes, context)}`;
	return {
		text:
			`insert into ${quotePath(getTableName(operation.table))} ` +
			`(${columns.map(quotePath).join(", ")}) values (${inserted}) ` +
			`on conflict (${target.map(quotePath).join(", ")}) ${action}` +
			returning(operation.returning),
		values: context.values,
	};
}

/** `column = ?` for every change. */
function assignments(changes: Record<string, unknown>, context: CompileContext): string {
	return Object.keys(changes)
		.map((column) => `${quotePath(column)} = ${push(context, changes[column])}`)
		.join(", ");
}

/** The from clause with its joins. */
function from(table: OperationTable, joins: JoinClause[], context: CompileContext): string {
	let output = ` from ${quotePath(getTableName(table))}`;
	for (let join of joins) {
		output +=
			` ${normalizeJoinType(join.type)} join ${quotePath(getTableName(join.table))}` +
			` on ${predicate(join.on, context)}`;
	}
	return output;
}

/** A where or having clause, every predicate required. */
function where(keyword: string, predicates: Predicate[], context: CompileContext): string {
	if (predicates.length === 0) return "";
	return ` ${keyword} ${predicates.map((each) => `(${predicate(each, context)})`).join(" and ")}`;
}

/** The group by clause. */
function groupBy(columns: string[]): string {
	return columns.length === 0 ? "" : ` group by ${columns.map(quotePath).join(", ")}`;
}

/** The order by clause. */
function orderBy(clauses: { column: string; direction: "asc" | "desc" }[]): string {
	if (clauses.length === 0) return "";
	return ` order by ${clauses
		.map((clause) => `${quotePath(clause.column)} ${compileOrderByDirection(clause.direction)}`)
		.join(", ")}`;
}

/** The returning clause. */
function returning(columns: "*" | string[] | undefined): string {
	if (columns === undefined) return "";
	return ` returning ${columns === "*" ? "*" : columns.map(quotePath).join(", ")}`;
}

/** The SQL operator of each binary comparison. */
const COMPARISONS: Record<string, string> = {
	eq: "=",
	ne: "<>",
	gt: ">",
	gte: ">=",
	lt: "<",
	lte: "<=",
	like: "like",
};

/**
 * One predicate. Equality with `null` reads `is null`, an empty `in` matches nothing and an
 * empty `notIn` everything, and `ilike` compares lowercased text.
 */
function predicate(clause: Predicate, context: CompileContext): string {
	switch (clause.type) {
		case "comparison":
			return comparison(clause, context);
		case "between":
			return `${quotePath(clause.column)} between ${push(context, clause.lower)} and ${push(context, clause.upper)}`;
		case "null":
			return `${quotePath(clause.column)} ${clause.operator === "isNull" ? "is null" : "is not null"}`;
		case "logical":
			if (clause.predicates.length === 0) return clause.operator === "and" ? "1 = 1" : "1 = 0";
			return clause.predicates
				.map((child) => `(${predicate(child, context)})`)
				.join(` ${clause.operator} `);
	}
}

/** A comparison predicate. */
function comparison(
	clause: Extract<Predicate, { type: "comparison" }>,
	context: CompileContext,
): string {
	let column = quotePath(clause.column);
	let isNull =
		clause.valueType === "value" && (clause.value === null || clause.value === undefined);
	if (clause.operator === "eq" && isNull) return `${column} is null`;
	if (clause.operator === "ne" && isNull) return `${column} is not null`;
	if (clause.operator === "in" || clause.operator === "notIn") {
		let values: unknown[] = Array.isArray(clause.value) ? clause.value : [];
		if (values.length === 0) return clause.operator === "in" ? "1 = 0" : "1 = 1";
		let keyword = clause.operator === "in" ? "in" : "not in";
		return `${column} ${keyword} (${values.map((value) => push(context, value)).join(", ")})`;
	}
	let value =
		clause.valueType === "column" ? quotePath(String(clause.value)) : push(context, clause.value);
	if (clause.operator === "ilike") return `lower(${column}) like lower(${value})`;
	return `${column} ${COMPARISONS[clause.operator] ?? "="} ${value}`;
}

/** A table's `c.json()` and `c.boolean()` columns, the ones SQLite stores in another form. */
function codecColumns(table: OperationTable): { json: string[]; boolean: string[] } {
	let json: string[] = [];
	let boolean: string[] = [];
	for (let [column, definition] of Object.entries(getTableColumnDefinitions(table))) {
		if (definition.type === "json") json.push(column);
		else if (definition.type === "boolean") boolean.push(column);
	}
	return { json, boolean };
}

/** `values` with every `c.json()` column as JSON text; `null` stays `null`. */
function encodeRecord(json: string[], values: Record<string, unknown>): Record<string, unknown> {
	if (json.length === 0) return values;
	let encoded = { ...values };
	for (let column of json) {
		let value = encoded[column];
		if (value !== null && value !== undefined) encoded[column] = JSON.stringify(value);
	}
	return encoded;
}

/** `operation` with the values it writes to `c.json()` columns as JSON text. */
export function encodeOperation(operation: DataManipulationOperation): DataManipulationOperation {
	if (!isWrite(operation) || operation.kind === "delete") return operation;
	let { json } = codecColumns(operation.table);
	if (json.length === 0) return operation;
	switch (operation.kind) {
		case "insert":
			return { ...operation, values: encodeRecord(json, operation.values) };
		case "insertMany":
			return { ...operation, values: operation.values.map((row) => encodeRecord(json, row)) };
		case "update":
			return { ...operation, changes: encodeRecord(json, operation.changes) };
		case "upsert":
			return {
				...operation,
				values: encodeRecord(json, operation.values),
				update: operation.update && encodeRecord(json, operation.update),
			};
	}
}

/**
 * The rows `operation` read, with `c.json()` text parsed and `c.boolean()` integers as booleans;
 * text that is not JSON stays text, and `null` stays `null`.
 */
export function decodeRows(
	operation: DataManipulationOperation,
	rows: Record<string, unknown>[],
): Record<string, unknown>[] {
	if (operation.kind === "raw" || operation.kind === "count" || operation.kind === "exists") {
		return rows;
	}
	let columns = codecColumns(operation.table);
	if (columns.json.length === 0 && columns.boolean.length === 0) return rows;
	return rows.map((row) => {
		let decoded = { ...row };
		for (let column of columns.json) {
			let value = decoded[column];
			if (typeof value === "string") decoded[column] = parseJson(value);
		}
		for (let column of columns.boolean) {
			let value = decoded[column];
			if (typeof value === "number" || typeof value === "bigint")
				decoded[column] = Number(value) !== 0;
		}
		return decoded;
	});
}

/** `text` parsed as JSON, or `text` itself when it is not JSON. */
function parseJson(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return text;
	}
}
