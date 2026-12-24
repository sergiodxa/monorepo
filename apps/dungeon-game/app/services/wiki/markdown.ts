/**
 * The pieces of Markdown the generated parts of the wiki are written with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A table, or nothing when it would have no rows. */
export function tableOf(
	columns: ReadonlyArray<string>,
	rows: ReadonlyArray<ReadonlyArray<string>>,
): string {
	if (rows.length === 0) return "";
	let line = (cells: ReadonlyArray<string>) => `| ${cells.join(" | ")} |`;
	return [line(columns), line(columns.map(() => "---")), ...rows.map(line)].join("\n");
}
