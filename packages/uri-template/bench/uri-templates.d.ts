/**
 * The part of the untyped `uri-templates` package the benchmarks call: building a template,
 * filling it with values, and reading a URI back with the strict check a router needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
declare module "uri-templates" {
	/** A compiled template. */
	interface UriTemplates {
		/** The template expanded with `values`. */
		fill(values: Record<string, unknown>): string;
		/** The values `uri` was expanded from, or `undefined` when a strict match fails. */
		fromUri(uri: string, options?: { strict?: boolean }): Record<string, unknown> | undefined;
	}

	/** Compiles `template`. */
	function uriTemplates(template: string): UriTemplates;

	export default uriTemplates;
}
