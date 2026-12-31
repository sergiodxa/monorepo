/**
 * The field that sets the measuring grid's size. It is a form to the same view with another grid,
 * so it works like the links beside it, and an island only so its arrows and an emptied field
 * apply without pressing Enter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle } from "@remix-run/component";

import { clientEntry, css, on } from "@remix-run/component";

import type { View } from "./view.js";

import { MAX_GRID, MIN_GRID } from "./grid.js";

/** What the page gives the island. */
export type GridFieldProps = {
	/** The open view, whose other parts the form keeps. */
	view: View;
};

/** The size of the grid's cells in pixels; empty for no grid. */
export const GridField: EntryComponent<GridFieldProps> = clientEntry(
	import.meta.url,
	function GridField(handle: Handle<GridFieldProps>) {
		return () => {
			let { grid, ...rest } = handle.props.view;
			return (
				<form action="/" mix={css({ display: "flex", alignItems: "center", gap: "6px" })}>
					{Object.entries(rest).map(
						([name, value]) =>
							value !== undefined && <input key={name} type="hidden" name={name} value={value} />,
					)}
					<label mix={css({ display: "flex", alignItems: "center", gap: "6px" })}>
						<span mix={css({ color: "var(--muted)" })}>Grid</span>
						<input
							key={`grid-${grid}`}
							type="number"
							name="grid"
							min={MIN_GRID}
							max={MAX_GRID}
							placeholder="off"
							defaultValue={grid}
							title="Cell size in pixels, drawn over the story; empty for none"
							mix={[
								css({
									inlineSize: "4.25rem",
									boxSizing: "border-box",
									padding: "3px 6px",
									border: "1px solid var(--line)",
									borderRadius: "5px",
									font: "inherit",
									color: "inherit",
									background: "transparent",
								}),
								on("change", (event) => event.currentTarget.form?.requestSubmit()),
							]}
						/>
						<span mix={css({ color: "var(--muted)" })}>px</span>
					</label>
				</form>
			);
		};
	},
);
