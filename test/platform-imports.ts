/**
 * Checker for the per-runtime `#platform/*` entries a package declares in its `imports` map:
 * every runtime condition in the order resolvers need, targets that exist under
 * `src/platform/`, and no `node:` import in a file a browser or an unknown runtime resolves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * The conditions every entry lists, in this order: a resolver takes the first key it matches,
 * workerd's resolvers also match `browser`, and Bun also matches `node`.
 */
export const PLATFORM_CONDITIONS = ["workerd", "browser", "bun", "node", "default"] as const;

/**
 * The conditions whose files must run without Node's built-in modules; workerd provides some
 * of them under `nodejs_compat`, so its variant's tests decide what it may import.
 */
const WEB_CONDITIONS = new Set(["browser", "default"]);

/** A `node:` module named by a static import, a re-export or a dynamic `import()`. */
const NODE_IMPORT = /(?:\bfrom|\bimport)\s*\(?\s*["']node:/;

/** What the checker reads about one package. */
export interface PlatformFacts {
	dir: string;
	/** The manifest's `imports` field as written, or `undefined` when it has none. */
	imports: unknown;
	/** The source of a package-relative file, or `null` when it does not exist. */
	read(path: string): string | null;
}

/**
 * Every way the package's `#platform/*` entries depart from the layout, one readable line
 * each; an empty list means they conform, as does a package with no such entry.
 */
export function platformImportProblems(facts: PlatformFacts): string[] {
	if (facts.imports === undefined || facts.imports === null) return [];
	let problems: string[] = [];
	for (let [specifier, entry] of Object.entries(facts.imports as Record<string, unknown>)) {
		if (!specifier.startsWith("#platform/")) continue;
		let name = specifier.slice("#platform/".length);
		let label = `${facts.dir}: ${specifier}`;
		if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
			problems.push(`${label} must map each condition to a file`);
			continue;
		}
		let conditions = Object.keys(entry);
		if (conditions.join() !== PLATFORM_CONDITIONS.join()) {
			problems.push(`${label} must list exactly ${PLATFORM_CONDITIONS.join(", ")}, in that order`);
		}
		for (let [condition, target] of Object.entries(entry as Record<string, unknown>)) {
			problems.push(...targetProblems(facts, label, name, condition, target));
		}
	}
	return problems;
}

/** What is wrong with one condition's target: its form, its existence and its imports. */
function targetProblems(
	facts: PlatformFacts,
	label: string,
	name: string,
	condition: string,
	target: unknown,
): string[] {
	let prefix = `./src/platform/${name}.`;
	if (typeof target !== "string" || !target.startsWith(prefix) || !target.endsWith(".ts")) {
		return [`${label} ${condition} must point at a ${prefix}<variant>.ts file`];
	}
	let source = facts.read(target.slice(2));
	if (source === null) return [`${label} ${condition} points at ${target}, which does not exist`];
	if (WEB_CONDITIONS.has(condition) && NODE_IMPORT.test(source)) {
		return [`${label} ${condition} resolves ${target}, which imports a node: module`];
	}
	return [];
}
