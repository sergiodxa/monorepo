/**
 * A table the reader sorts by any of its columns. The server marks the table and the wiki's script adds the
 * buttons, so without script it is the same table as any other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixElement, RemixNode } from "@remix-run/component";

/** Marks a table to sort; its value describes a button, with {@link COLUMN} for the column's name. */
export const SORTABLE_ATTRIBUTE = "data-wiki-sortable";

/** Stands for the column's name in the description of a button. */
export const COLUMN = "{column}";

/** Types of {@link Sortable}. */
export namespace Sortable {
	/** The tables written inside `<sortable>`, and the words of the interface they carry. */
	export interface Props {
		label?: string;
		children?: RemixNode;
	}
}

/** Marks each table inside it, which stays where it was written to look like the tables around it. */
export function Sortable(handle: Handle<Sortable.Props>) {
	return () => {
		let { children, label = "" } = handle.props;
		let tables = Array.isArray(children) ? children.flat() : [children];
		return <>{tables.map((table) => (isElement(table) ? mark(table, label) : table))}</>;
	};
}

/** Whether a node is an element rather than text or nothing. */
function isElement(node: RemixNode): node is RemixElement {
	return typeof node === "object" && node !== null && "props" in node;
}

/** The same element with the attribute the script looks for. */
function mark(table: RemixElement, label: string): RemixElement {
	return { ...table, props: { ...table.props, [SORTABLE_ATTRIBUTE]: label } };
}
