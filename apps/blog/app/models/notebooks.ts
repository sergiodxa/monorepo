/**
 * Notebooks: topics drawn as school folders in the Schoolroom, one per subject the author is
 * learning. A notebook lists the TILs and notes filed in it, grouped by the section each post
 * names, in the order the notebook lists its sections.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { field } from "@sdxc/data-model";

import { Topics } from "./topics";

/** The folder colors a notebook can take, each a different binder on the shelf. */
export const NOTEBOOK_COLORS = ["red", "blue", "yellow", "green", "purple", "orange"] as const;

export const Notebooks = Topics.extend("notebook", {
	meta: {
		color: field.enum(NOTEBOOK_COLORS).default("green"),
		/** The subject written on the folder's label, when it differs from the title. */
		subject: field.text(),
		/** The separators, one per line, in the order the folder files them. */
		sections: field.text().default(""),
	},
});

/**
 * A notebook's separators in order, blank lines and repeats left out.
 *
 * @param stored The `sections` meta as saved.
 */
export function notebookSections(stored: string): Array<string> {
	return [
		...new Set(
			stored
				.split("\n")
				.map((line) => line.trim())
				.filter(Boolean),
		),
	];
}

/** A notebook, as reads return it. */
export type Notebook = ModelRow<typeof Notebooks>;

export default Notebooks;
