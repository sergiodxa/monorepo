/**
 * Two labeled runs of options in one list, and the same grouping inside a menu.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { CreditCardIcon, LogOutIcon, SettingsIcon, UserIcon, UsersIcon } from "@sdxc/icons";

import { Button } from "./button.js";
import { Header } from "./header.js";
import { ListBox } from "./listbox.js";
import { Menu } from "./menu.js";
import { Section } from "./section.js";

export default {
	inListBox: () => (
		<ListBox aria-label="Notify me about" multiple style={{ maxInlineSize: "18rem" }}>
			<Section aria-labelledby="notify-incidents">
				<Header id="notify-incidents">Incidents</Header>
				<ListBox.Item value="opened" defaultChecked>
					Opened
				</ListBox.Item>
				<ListBox.Item value="resolved" defaultChecked>
					Resolved
				</ListBox.Item>
			</Section>
			<Section aria-labelledby="notify-billing">
				<Header id="notify-billing">Billing</Header>
				<ListBox.Item value="invoice">New invoice</ListBox.Item>
				<ListBox.Item value="failed">Payment failed</ListBox.Item>
			</Section>
		</ListBox>
	),
	inMenu: () => (
		<>
			<Button commandfor="account-menu" command="toggle-popover" variant="outline">
				Sergio Xalambrí
			</Button>
			<Menu id="account-menu" aria-label="Account" placement="bottom">
				<Section aria-labelledby="account-heading">
					<Header id="account-heading">Account</Header>
					<Menu.Item href="/settings/profile">
						<UserIcon aria-hidden="true" />
						Profile
					</Menu.Item>
					<Menu.Item href="/settings/billing">
						<CreditCardIcon aria-hidden="true" />
						Billing
					</Menu.Item>
				</Section>
				<Menu.Separator />
				<Section aria-labelledby="workspace-heading">
					<Header id="workspace-heading">Workspace</Header>
					<Menu.Item href="/settings/members">
						<UsersIcon aria-hidden="true" />
						Members
					</Menu.Item>
					<Menu.Item href="/settings/general">
						<SettingsIcon aria-hidden="true" />
						General
					</Menu.Item>
				</Section>
				<Menu.Separator />
				<Menu.Item danger>
					<LogOutIcon aria-hidden="true" />
					Sign out
				</Menu.Item>
			</Menu>
		</>
	),
} satisfies Stories;
