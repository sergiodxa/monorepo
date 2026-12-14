/**
 * The `#platform/reader` variant Node resolves: V8 finds field ends fastest through `indexOf`
 * cursors, and allocates a record from a compiled object literal several times faster than it
 * assigns the same keys one by one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { RecordBuilder, ReaderPlatform } from "./types.js";

/** Builders by header, so reading many files of one format compiles one builder. */
const BUILDERS = new Map<string, RecordBuilder>();

/** Headers kept compiled; the cache starts over once it holds this many. */
const BUILDER_LIMIT = 64;

/**
 * Compiles a builder whose literal names each header field as a JSON string key. A header
 * naming `__proto__`, which a literal would read as the prototype, and a process that forbids
 * code generation from strings both answer `undefined`, so the reader assigns keys instead.
 *
 * @param head - The header's field names
 * @returns The builder, or `undefined` when assignment must build the records
 */
function compileRecord(head: readonly string[]): RecordBuilder | undefined {
	if (head.includes("__proto__")) return undefined;
	let key = JSON.stringify(head);
	let cached = BUILDERS.get(key);
	if (cached) return cached;

	let literal = head.map((name, index) => `${JSON.stringify(name)}: fields[${index}]`).join(", ");
	let builder: RecordBuilder;
	try {
		// oxlint-disable-next-line typescript/no-implied-eval -- the literal's keys are JSON strings, so a header cannot inject code
		builder = new Function("fields", `return { ${literal} };`) as RecordBuilder;
	} catch {
		return undefined;
	}
	if (BUILDERS.size >= BUILDER_LIMIT) BUILDERS.clear();
	BUILDERS.set(key, builder);
	return builder;
}

/** Finds field ends through `indexOf` cursors and builds records from compiled literals. */
export default {
	variant: "node",
	scanByCode: false,
	compileRecord,
} satisfies ReaderPlatform;
