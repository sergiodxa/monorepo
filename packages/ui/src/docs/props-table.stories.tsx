/**
 * A request body's fields with an object that opens its own fields in place, and a component's few
 * props.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { PropsTable } from "./props-table.js";

/** Every string the table prints. */
const LABELS: PropsTable.Labels = {
	name: "Name",
	type: "Type",
	default: "Default",
	required: "Required",
	description: "Description",
	yes: "Yes",
	no: "No",
	showChildren: "Show child parameters",
	hideChildren: "Hide child parameters",
};

/** One documented field and the fields inside it. */
interface Field {
	name: string;
	type: string;
	default?: string;
	required?: boolean;
	description: string;
	children?: Field[];
}

/** An HTTP monitor's fields, the way a request-body reference lists them. */
const MONITOR: Field[] = [
	{ name: "url", type: "string", required: true, description: "The address every probe requests." },
	{
		name: "method",
		type: '"GET" | "HEAD" | "POST" | "PUT" | "PATCH" | "DELETE"',
		default: '"GET"',
		description: "The HTTP method each probe sends.",
	},
	{
		name: "intervalSeconds",
		type: "number",
		default: "60",
		description: "How often each region probes.",
	},
	{
		name: "assertions",
		type: "object",
		description: "What a response must satisfy to count as up.",
		children: [
			{ name: "status", type: "number", default: "200", description: "The status code to expect." },
			{
				name: "maxLatencyMs",
				type: "number",
				description: "The slowest response that still passes.",
			},
			{ name: "bodyContains", type: "string", description: "Text the body must include." },
		],
	},
];

/** The props of a button. */
const BUTTON: Field[] = [
	{
		name: "variant",
		type: '"solid" | "outline" | "ghost"',
		default: '"solid"',
		description: "How much weight the button carries beside the others around it.",
	},
	{
		name: "isPending",
		type: "boolean",
		default: "false",
		description: "Shows a spinner and ignores presses while the work runs.",
	},
];

/** The table over one set of fields. */
function FieldsTable(handle: Handle<{ label: string; fields: Field[] }>) {
	return () => (
		<PropsTable
			aria-label={handle.props.label}
			labels={LABELS}
			items={handle.props.fields}
			childrenOf={(field) => field.children}
		>
			{(field) => (
				<PropsTable.Row
					key={field.name}
					name={field.name}
					type={field.type}
					default={field.default}
					required={field.required}
				>
					{field.description}
				</PropsTable.Row>
			)}
		</PropsTable>
	);
}

export default {
	nestedFields: () => <FieldsTable label="HTTP monitor fields" fields={MONITOR} />,
	componentProps: () => <FieldsTable label="Button props" fields={BUTTON} />,
	nestedFieldsOpen: () => (
		<div data-story-press="summary">
			<FieldsTable label="HTTP monitor fields" fields={MONITOR} />
		</div>
	),
} satisfies Stories;
