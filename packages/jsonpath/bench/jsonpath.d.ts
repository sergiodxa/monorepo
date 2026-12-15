/**
 * The calls the benchmarks make into jsonpath, which ships no types of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
declare module "jsonpath" {
	/** The values `path` selects from `document`, parsing `path` on every call. */
	function query(document: unknown, path: string): unknown[];

	const jsonpath: { query: typeof query };
	export default jsonpath;
}
