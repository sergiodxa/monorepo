/**
 * A table of a reference page: two columns, more of them than a phone holds, and no rows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import ReferenceTable from "~/resources/components/reference-table";

export default {
	twoColumns: () => (
		<ReferenceTable
			label="Values"
			columns={["Value", "Meaning"]}
			rows={[
				[<code>sm</code>, "Fits inside a table cell"],
				[<code>md</code>, "The size every other control is drawn beside"],
			]}
		/>
	),
	manyColumns: () => (
		<ReferenceTable
			label="Variables"
			columns={["Variable", "Light", "Dark", "Used by", "Meaning"]}
			rows={[
				[
					<code>--ui-neutral-border-strong</code>,
					<code>oklch(0.7 0.01 275)</code>,
					<code>oklch(0.45 0.01 275)</code>,
					"Every hovered card",
					"The border of something the reader is pointing at",
				],
			]}
		/>
	),
} satisfies Stories;
