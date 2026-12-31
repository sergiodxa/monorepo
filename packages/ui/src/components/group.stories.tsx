/**
 * Controls joined into one: a key with its copy button, a currency before its amount, units around a
 * value, and an invalid pair with a button that clears it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { CheckIcon, ClipboardIcon, XIcon } from "@sdxc/icons";
import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import {
	clearField,
	COPY_COMMAND,
	copyToClipboard,
	SEARCH_FIELD_CLEAR_COMMAND,
} from "../mixins/index.js";

import { Button } from "./button.js";
import { Description } from "./description.js";
import { FieldError } from "./field-error.js";
import { Group } from "./group.js";
import { Input } from "./input.js";
import { Label } from "./label.js";
import { Select } from "./select.js";

/** A secret key hydrated so its button copies it and shows a check. */
export const SecretKey = clientEntry(import.meta.url, function SecretKey(handle: Handle) {
	let copied = false;

	return () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("24rem")]}>
			<Label htmlFor="secret-key">Secret key</Label>
			<Group>
				<Input id="secret-key" name="apiKey" readOnly value="acme_test_51Nc8yR2eZvKYlo2C" />
				<Button
					variant="outline"
					color="neutral"
					commandfor="secret-key"
					command={COPY_COMMAND}
					aria-label={copied ? "Copied" : "Copy"}
					mix={[
						copyToClipboard(),
						on<HTMLButtonElement, "ui:copy">("ui:copy", (event) => {
							copied = event.success;
							void handle.update();
						}),
					]}
				>
					{copied ? <CheckIcon /> : <ClipboardIcon />}
				</Button>
			</Group>
			<Description>Rotating the key revokes the previous one after an hour.</Description>
		</div>
	);
});

/** A teammate's email hydrated so its button empties the field. */
export const InviteEmail = clientEntry(import.meta.url, function InviteEmail() {
	return () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("24rem")]}>
			<Group aria-invalid="true">
				<Input
					id="invite-email"
					name="email"
					type="email"
					defaultValue="sergio@acme"
					aria-label="Teammate's email"
					aria-invalid="true"
					aria-describedby="invite-email-error"
				/>
				<Button
					variant="outline"
					color="neutral"
					commandfor="invite-email"
					command={SEARCH_FIELD_CLEAR_COMMAND}
					aria-label="Clear the email"
					mix={clearField()}
				>
					<XIcon />
				</Button>
			</Group>
			<FieldError id="invite-email-error">Enter a full address, like sergio@acme.com.</FieldError>
		</div>
	);
});

export default {
	inputAndButton: () => <SecretKey />,
	selectAndInput: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("24rem")]}>
			<Label htmlFor="invoice-total">Invoice total</Label>
			<Group>
				<Select name="currency" aria-label="Currency">
					<Select.Option value="eur" selected>
						EUR
					</Select.Option>
					<Select.Option value="usd">USD</Select.Option>
					<Select.Option value="gbp">GBP</Select.Option>
				</Select>
				<Input
					id="invoice-total"
					name="amount"
					type="number"
					min={0}
					step={0.01}
					defaultValue="1250.00"
				/>
			</Group>
		</div>
	),
	textAroundAnInput: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("24rem")]}>
			<Label id="slug-label" htmlFor="slug">
				Workspace URL
			</Label>
			<Group>
				<Group.Text id="slug-prefix" htmlFor="slug">
					pulse.dev/
				</Group.Text>
				<Input
					id="slug"
					name="slug"
					defaultValue="northwind"
					aria-labelledby="slug-label"
					aria-describedby="slug-prefix"
				/>
			</Group>
			<Label id="latency-label" htmlFor="latency">
				Latency budget
			</Label>
			<Group>
				<Input
					id="latency"
					name="latency"
					type="number"
					defaultValue="250"
					aria-labelledby="latency-label"
					aria-describedby="latency-unit"
				/>
				<Group.Text id="latency-unit" htmlFor="latency">
					ms
				</Group.Text>
			</Group>
		</div>
	),
	invalid: () => <InviteEmail />,
} satisfies Stories;
