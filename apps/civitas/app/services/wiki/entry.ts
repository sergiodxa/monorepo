/**
 * What the engine adds to a page whose subject is in one of its catalogs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Infobox } from "@sdxc/wiki";

import type { Writing } from "./words";

/** The name, the picture and the numbers of a page; its text stays in its file. */
export interface Entry {
	title: string;
	/** The categories beside that of its folder, the first being the one whose pages it is listed with. */
	categories?: readonly string[];
	icon?: string;
	infobox?: Infobox;
}

/** Writes the entry of a page in a language. */
export type EntryOf = (writing: Writing) => Entry;
