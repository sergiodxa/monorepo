/**
 * The shape of a country's street names: groups of names by what they commemorate, each with the
 * kinds of road it suits best. A country adds its own list in a module beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The kinds of road a name can be given to; the translations word each kind. */
export type StreetKind = "street" | "avenue" | "arterial" | "freeway" | "highway" | "passage";

/** Names that commemorate one kind of thing, in the order a city hands them out. */
export interface StreetNameGroup {
	id: string;
	/** The kinds of road these names suit best, most suited first; any kind may still take them. */
	prefer: ReadonlyArray<StreetKind>;
	names: ReadonlyArray<string>;
}

/**
 * One country's street names, which the "suggest a name" button offers for a numbered street.
 * Every name is unique across its groups, so a suggestion never offers the same name twice.
 */
export interface StreetNameList {
	/** ISO 3166-1 alpha-2 code, lowercase. */
	country: string;
	groups: ReadonlyArray<StreetNameGroup>;
}
