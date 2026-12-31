/**
 * A component's props as a table: required and optional ones, a union of values, a long type and
 * none at all.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import PropsReference from "~/resources/components/props-reference";

export default {
	usual: () => (
		<PropsReference
			label="Badge props"
			rows={[
				{
					name: "color",
					type: "Badge.Color",
					description: "The tone, which says how the status should be read. See `Badge.Color`.",
					optional: true,
					values: ["neutral", "brand", "success", "warning", "danger"],
				},
				{
					name: "children",
					type: "RemixNode",
					description: "The status itself.",
					optional: false,
					values: [],
				},
				{
					name: "onDescribeTheItemToAssistiveTechnology",
					type: "(item: Record<string, unknown>, context: { index: number; total: number }) => string",
					description: "",
					optional: true,
					values: [],
				},
			]}
		/>
	),
	renamedColumn: () => (
		<PropsReference
			label="Parameters"
			nameLabel="Parameter"
			rows={[
				{ name: "url", type: "URL", description: "What to read.", optional: false, values: [] },
			]}
		/>
	),
} satisfies Stories;
