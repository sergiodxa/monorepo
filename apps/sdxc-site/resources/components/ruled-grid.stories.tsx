/**
 * A grid of links divided by hairlines, with names alone, with a line under each, and with fewer
 * cells than a row holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import RuledGrid, { RuledCell } from "~/resources/components/ruled-grid";

export default {
	names: () => (
		<RuledGrid min="12rem">
			{["border", "padding", "text", "when", "containerQueryWithALongName"].map((name) => (
				<RuledCell key={name} href={`#${name}`} name={name} />
			))}
		</RuledGrid>
	),
	described: () => (
		<RuledGrid min="18rem">
			<RuledCell
				href="#result"
				name="@sdxc/result"
				description="Success and failure as values, so a function's type says how it can go wrong."
				entry
			/>
			<RuledCell href="#zip" name="@sdxc/zip" description="Reads and writes archives." entry />
		</RuledGrid>
	),
} satisfies Stories;
