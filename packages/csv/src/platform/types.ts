/**
 * The contract every `#platform/reader` variant meets. TypeScript checks each variant file
 * against it, so the reader gets one shape on every runtime and the tests can name which
 * variant a runtime resolved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Builds one keyed record from fields listed in header order. */
export type RecordBuilder = (fields: readonly string[]) => Record<string, string>;

/** One runtime's fastest way to split fields and to key records by the header. */
export interface ReaderPlatform {
	/** The file the runtime resolved, which the per-variant tests assert. */
	variant: "bun" | "node" | "web";
	/**
	 * Compares each character code of an unquoted field, which JavaScriptCore runs fastest;
	 * V8 runs fastest keeping a cursor per boundary at its next `indexOf` match.
	 */
	scanByCode: boolean;
	/**
	 * Builds records for one header as an object literal, whose every record the engine
	 * allocates in one step, or answers `undefined` where the reader assigns keys one by one.
	 * Every record holds each name as an own key, `__proto__` included.
	 */
	compileRecord: (head: readonly string[]) => RecordBuilder | undefined;
}
