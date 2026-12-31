/**
 * A set of choices that must keep one pick, the same set in a row, and a required choice left empty.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import { ariaChecked } from "../mixins/index.js";

import { CheckboxGroup } from "./checkbox-group.js";
import { Checkbox } from "./checkbox.js";
import { Description } from "./description.js";
import { FieldError } from "./field-error.js";
import { Label } from "./label.js";

/** Where an incident notification can be delivered, in the order the form lists them. */
const CHANNELS = [
	{ value: "email", label: "Email", hint: "ops@acme.com" },
	{ value: "sms", label: "SMS", hint: "+1 415 555 0134" },
	{ value: "slack", label: "Slack", hint: "#incidents" },
	{ value: "webhook", label: "Webhook", hint: "Disabled until a URL is saved", disabled: true },
];

/** Delivery channels hydrated so clearing the last one shows the error. */
export const IncidentChannels = clientEntry(
	import.meta.url,
	function IncidentChannels(handle: Handle) {
		let chosen = new Set(["email"]);

		return () => (
			<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("26rem")]}>
				<CheckboxGroup
					orientation="vertical"
					aria-labelledby="channels-label"
					aria-describedby="channels-hint channels-error"
					aria-invalid={chosen.size === 0 ? "true" : undefined}
					mix={vstack({ gap: 3, align: "stretch" })}
				>
					<Label id="channels-label">Page me about incidents on</Label>
					{CHANNELS.map((channel) => (
						<Checkbox
							key={channel.value}
							name="channels"
							value={channel.value}
							checked={chosen.has(channel.value)}
							disabled={channel.disabled}
							mix={[
								ariaChecked(),
								on<HTMLInputElement, "change">("change", (event) => {
									if (event.currentTarget.checked) chosen.add(channel.value);
									else chosen.delete(channel.value);
									void handle.update();
								}),
							]}
						>
							<span mix={vstack({ gap: 0, align: "start" })}>
								<span mix={text("sm")}>{channel.label}</span>
								<span mix={[text("xs"), fg("neutral")]}>{channel.hint}</span>
							</span>
						</Checkbox>
					))}
				</CheckboxGroup>
				<Description id="channels-hint">
					Severity 1 pages go to every channel you keep on.
				</Description>
				<FieldError id="channels-error" hidden={chosen.size > 0}>
					Pick at least one channel.
				</FieldError>
			</div>
		);
	},
);

export default {
	keepOne: () => <IncidentChannels />,
	horizontal: () => (
		<CheckboxGroup aria-label="Notify me by" orientation="horizontal">
			<Checkbox name="notify" value="email" defaultChecked>
				Email
			</Checkbox>
			<Checkbox name="notify" value="sms">
				SMS
			</Checkbox>
			<Checkbox name="notify" value="push">
				Push
			</Checkbox>
		</CheckboxGroup>
	),
	invalid: () => (
		<CheckboxGroup aria-labelledby="terms-label" aria-invalid="true" aria-describedby="terms-error">
			<Label id="terms-label">Terms of service</Label>
			<Checkbox name="terms" value="accepted" required>
				I accept the Acme terms of service
			</Checkbox>
			<FieldError id="terms-error">Accept the terms to create your account.</FieldError>
		</CheckboxGroup>
	),
} satisfies Stories;
