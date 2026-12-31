/**
 * A row with media, text and an action: notification channels with switches, and rows with fewer
 * parts or a long description.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BellIcon, MailIcon, SmartphoneIcon } from "@sdxc/icons";
import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { Button } from "./button.js";
import { Header } from "./header.js";
import { Item } from "./item.js";
import { Switch } from "./switch.js";

/** The channels a notification goes out on, each with its icon and whether it is on. */
const CHANNELS = [
	{
		id: "email",
		title: "Email",
		description: "A digest every weekday morning, plus anything urgent.",
		icon: MailIcon,
		enabled: true,
	},
	{
		id: "push",
		title: "Push",
		description: "Only mentions and direct replies, on this device.",
		icon: BellIcon,
		enabled: true,
	},
	{
		id: "sms",
		title: "SMS",
		description: "Security alerts only. Standard rates apply.",
		icon: SmartphoneIcon,
		enabled: false,
	},
];

export default {
	settingsList: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("26rem")]}>
			<Header>Notifications</Header>
			{CHANNELS.map((channel) => (
				<Item key={channel.id}>
					<Item.Media>
						<channel.icon aria-hidden="true" />
					</Item.Media>
					<Item.Content>
						<Item.Title>{channel.title}</Item.Title>
						<Item.Description>{channel.description}</Item.Description>
					</Item.Content>
					<Item.Actions>
						<Switch
							name={channel.id}
							defaultChecked={channel.enabled}
							aria-label={`Notify me by ${channel.title}`}
						/>
					</Item.Actions>
				</Item>
			))}
		</div>
	),
	titleOnly: () => (
		<Item mix={maxIs("26rem")}>
			<Item.Content>
				<Item.Title>Weekly report</Item.Title>
			</Item.Content>
		</Item>
	),
	longDescription: () => (
		<Item mix={maxIs("26rem")}>
			<Item.Media>
				<MailIcon aria-hidden="true" />
			</Item.Media>
			<Item.Content>
				<Item.Title>Forward every invoice to the accounting address</Item.Title>
				<Item.Description>
					A copy of each invoice goes to billing@acme.com the moment it is issued, including the
					credit notes and the corrected ones that follow a refund.
				</Item.Description>
			</Item.Content>
			<Item.Actions>
				<Button size="sm" variant="outline" color="neutral">
					Edit
				</Button>
			</Item.Actions>
		</Item>
	),
} satisfies Stories;
