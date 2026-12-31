/**
 * A form field in each of its shapes: with help, refused, and around a select and a text area.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Input, Select, TextArea } from "@sdxc/ui";

import Field from "~/resources/components/field";

export default {
	usual: () => (
		<Field label="Monitor Name" description="A descriptive name for your monitor.">
			<Input name="name" defaultValue="Home page" />
		</Field>
	),
	refused: () => (
		<Field
			label="URL to Monitor"
			description="The URL of the service you want to monitor."
			error="Enter a full URL, such as https://example.com."
			errorId="url-error"
		>
			<Input name="url" defaultValue="acme" aria-invalid="true" aria-describedby="url-error" />
		</Field>
	),
	select: () => (
		<Field label="Region">
			<Select name="region">
				<option>Western Europe</option>
			</Select>
		</Field>
	),
	textArea: () => (
		<Field label="Zone File" error="We could not read that zone file." errorId="zone-error">
			<TextArea name="zone" aria-invalid="true" aria-describedby="zone-error" />
		</Field>
	),
} satisfies Stories;
