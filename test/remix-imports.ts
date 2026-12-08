/**
 * Scanner for Remix specifiers on the wrong side of the package/app line: a package imports
 * the scoped `@remix-run/*` package that defines each module and an app imports `remix/<path>`,
 * while both augment the scoped module, the one TypeScript merges every augmentation into.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CodemodError } from "@sdxc/codemod";
import type { Result } from "@sdxc/result";

import { findModuleReferences } from "@sdxc/codemod";
import { isFailure, success } from "@sdxc/result";

/** A module specifier found in a source file, located for the failure message. */
export interface CrossedSpecifier {
	line: number;
	specifier: string;
	/** How the file names the module: importing it, replacing it in a test, or augmenting it. */
	kind: SpecifierKind;
}

/**
 * An `augmentation` merges into the module it names, so it names the module that defines the
 * export. A `mock` in an app names `remix/<path>` to replace it for app code alone, or the
 * scoped module to replace it for the packages that import it too.
 */
export type SpecifierKind = "import" | "mock" | "augmentation";

/** Which spelling the scanned file must use: scoped packages in a package, `remix` in an app. */
export type ImportSide = "package" | "app";

/** Vitest's functions that replace the module their argument names for every importer. */
const VITEST_MOCKS = ["vi.mock", "vi.doMock", "vi.unmock", "vi.doUnmock"];

/** Vitest's module-id functions, whose argument names a module as an import does. */
const VITEST_CALLS = [...VITEST_MOCKS, "vi.importActual", "vi.importMock"];

/** `declare module "…"` blocks, which augment a module by the same specifier an import uses. */
const AUGMENTATION = /declare\s+module\s+(["'])([^"']+)\1/g;

/** `@jsxImportSource` pragmas, whose module the file's JSX imports its runtime from. */
const JSX_PRAGMA = /@jsxImportSource\s+(\S+?)(?:\s|\*\/|$)/gm;

/**
 * Every specifier `source` imports, re-exports, mocks, augments or takes its JSX runtime from, in
 * source order with its line: each names a module the same way an import does.
 */
export function findSpecifiers(
	filename: string,
	source: string,
): Result<CrossedSpecifier[], CodemodError> {
	let references = findModuleReferences(filename, source, {
		calls: VITEST_CALLS,
		importTypes: true,
	});
	if (isFailure(references)) return references;
	let found: CrossedSpecifier[] = references.data.map((reference) => ({
		line: source.slice(0, reference.specifierRange.start).split("\n").length,
		specifier: reference.specifier,
		kind: VITEST_MOCKS.includes(reference.callee ?? "") ? "mock" : "import",
	}));
	for (let match of source.matchAll(JSX_PRAGMA)) {
		let line = source.slice(0, match.index).split("\n").length;
		found.push({ line, specifier: match[1] ?? "", kind: "import" });
	}
	for (let match of source.matchAll(AUGMENTATION)) {
		let line = source.slice(0, match.index).split("\n").length;
		found.push({ line, specifier: match[2] ?? "", kind: "augmentation" });
	}
	return success(found.sort((first, second) => first.line - second.line));
}

/** Whether `specifier` reaches Remix through the `remix` package. */
export function isRemixSpecifier(specifier: string): boolean {
	return specifier === "remix" || specifier.startsWith("remix/");
}

/** The package a bare specifier installs from: `@scope/name` or `name`. */
export function packageName(specifier: string): string {
	let parts = specifier.split("/");
	return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : (parts[0] ?? specifier);
}

/**
 * The Remix specifiers in `source` that its side spells the other way. A package names scoped
 * packages throughout; an app imports through `remix` and augments the scoped module, since
 * TypeScript splits a context augmented under both names. An app's mock may name either. `scoped` names the packages `remix`
 * re-exports; one outside it, such as `@remix-run/ui`, is imported directly on either side.
 */
export function findCrossedSpecifiers(
	filename: string,
	source: string,
	side: ImportSide,
	scoped: ReadonlySet<string>,
): Result<CrossedSpecifier[], CodemodError> {
	let specifiers = findSpecifiers(filename, source);
	if (isFailure(specifiers)) return specifiers;
	return success(
		specifiers.data.filter(({ specifier, kind }) => {
			if (side === "package" || kind === "augmentation") return isRemixSpecifier(specifier);
			if (kind === "mock") return false;
			return specifier.startsWith("@remix-run/") && scoped.has(packageName(specifier));
		}),
	);
}
