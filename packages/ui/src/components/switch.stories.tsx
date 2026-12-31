/**
 * A panel of switches, each with what it turns on, a switch after its label, and ones that are locked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { clientEntry, css } from "@remix-run/component";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { ariaChecked } from "../mixins/index.js";

import { Card } from "./card.js";
import { Label } from "./label.js";
import { Separator } from "./separator.js";
import { Switch } from "./switch.js";
import { Text } from "./text.js";

/** The preferences the panel offers. */
const PREFERENCES = [
	{
		name: "incidents",
		label: "Incident alerts",
		description: "Email the on-call address the moment a monitor goes down.",
		on: true,
	},
	{
		name: "digest",
		label: "Weekly digest",
		description: "One summary every Monday with uptime and response times.",
		on: true,
	},
	{
		name: "marketing",
		label: "Product news",
		description: "Occasional notes about new features. No more than once a month.",
		on: false,
	},
];

/** A panel of switches whose `aria-checked` follows each one. */
export const Notifications = clientEntry(import.meta.url, function Notifications() {
	return () => (
		<Card mix={[is("full"), maxIs("26rem")]}>
			<Card.Header>
				<Card.Title>Notifications</Card.Title>
				<Card.Description>Choose what we email you about.</Card.Description>
			</Card.Header>
			<Card.Content mix={vstack({ gap: 4, align: "stretch" })}>
				{PREFERENCES.map((preference, index) => (
					<div key={preference.name} mix={vstack({ gap: 4, align: "stretch" })}>
						{index > 0 ? <Separator /> : null}
						<label
							htmlFor={`notify-${preference.name}`}
							mix={[
								hstack({ gap: 4, align: "start", justify: "between" }),
								css({ cursor: "pointer" }),
							]}
						>
							<span mix={vstack({ gap: 1, align: "start" })}>
								<span mix={[text("sm"), weight("medium")]}>{preference.label}</span>
								<Text>{preference.description}</Text>
							</span>
							<Switch
								id={`notify-${preference.name}`}
								name={preference.name}
								defaultChecked={preference.on}
								mix={[ariaChecked(), css({ flexShrink: "0" })]}
							/>
						</label>
					</div>
				))}
			</Card.Content>
		</Card>
	);
});

export default {
	notifications: () => <Notifications />,
	labelFirst: () => (
		<Label mix={hstack({ gap: 3, align: "center" })}>
			Email me when a deploy fails
			<Switch name="deployAlerts" defaultChecked />
		</Label>
	),
	disabled: () => (
		<div mix={vstack({ gap: 4, align: "start" })}>
			<div mix={hstack({ gap: 3, align: "center" })}>
				<Switch aria-label="Dark mode" checked disabled />
				<Text>Dark mode is set for everyone in the Acme organization.</Text>
			</div>
			<div mix={hstack({ gap: 3, align: "center" })}>
				<Switch aria-label="Single sign-on" disabled />
				<Text>Single sign-on needs the Business plan.</Text>
			</div>
		</div>
	),
} satisfies Stories;
