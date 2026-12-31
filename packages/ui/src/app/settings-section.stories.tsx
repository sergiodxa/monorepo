/**
 * Settings sections by how they save: a form with its Save button, switches that save as they flip,
 * a table of members, and rows whose button acts at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Button } from "../components/button.js";
import { Input } from "../components/input.js";
import { LinkButton } from "../components/link-button.js";
import { Select } from "../components/select.js";
import { Switch } from "../components/switch.js";

import { SettingsSection } from "./settings-section.js";
import { Table } from "./table.js";

/** The team's members. */
const MEMBERS = [
	{ email: "ada@acme.dev", role: "Owner" },
	{ email: "grace@acme.dev", role: "Admin" },
	{ email: "linus@acme.dev", role: "Member" },
];

export default {
	explicitSave: () => (
		<SettingsSection save="explicit">
			<SettingsSection.Header>
				<SettingsSection.Title>Monitor defaults</SettingsSection.Title>
				<SettingsSection.Description>
					Applied to every monitor you create from now on.
				</SettingsSection.Description>
			</SettingsSection.Header>
			<SettingsSection.Form action="?">
				<SettingsSection.Row>
					<SettingsSection.Label for="settings-interval">Check interval</SettingsSection.Label>
					<SettingsSection.Help>How often each URL is requested.</SettingsSection.Help>
					<SettingsSection.Control>
						<Select id="settings-interval" name="interval">
							<Select.Option value="30">Every 30 seconds</Select.Option>
							<Select.Option value="60" selected>
								Every minute
							</Select.Option>
							<Select.Option value="300">Every 5 minutes</Select.Option>
						</Select>
					</SettingsSection.Control>
				</SettingsSection.Row>
				<SettingsSection.Row>
					<SettingsSection.Label for="settings-timeout">Timeout</SettingsSection.Label>
					<SettingsSection.Help>A check slower than this counts as down.</SettingsSection.Help>
					<SettingsSection.Control>
						<Input id="settings-timeout" name="timeoutMs" type="number" defaultValue="10000" />
					</SettingsSection.Control>
				</SettingsSection.Row>
				<SettingsSection.Row layout="stacked">
					<SettingsSection.Label for="settings-email">Alert email</SettingsSection.Label>
					<SettingsSection.Control>
						<Input
							id="settings-email"
							name="alertEmail"
							type="email"
							defaultValue="oncall@acme.dev"
						/>
					</SettingsSection.Control>
				</SettingsSection.Row>
				<SettingsSection.Footer>
					<SettingsSection.Save>Save defaults</SettingsSection.Save>
				</SettingsSection.Footer>
			</SettingsSection.Form>
		</SettingsSection>
	),
	instantSave: () => (
		<SettingsSection save="instant">
			<SettingsSection.Header>
				<SettingsSection.Title>Notifications</SettingsSection.Title>
				<SettingsSection.Description>
					Each change saves as soon as you flip it.
				</SettingsSection.Description>
			</SettingsSection.Header>
			<SettingsSection.Form action="?">
				<SettingsSection.Row layout="inline-switch">
					<SettingsSection.Label id="settings-down">
						Email me when a monitor goes down
					</SettingsSection.Label>
					<SettingsSection.Control>
						<Switch name="emailOnDown" aria-labelledby="settings-down" checked />
					</SettingsSection.Control>
				</SettingsSection.Row>
				<SettingsSection.Row layout="inline-switch">
					<SettingsSection.Label id="settings-weekly">Weekly uptime report</SettingsSection.Label>
					<SettingsSection.Help id="settings-weekly-help">
						Sent on Monday at 9:00 in your time zone.
					</SettingsSection.Help>
					<SettingsSection.Control>
						<Switch
							name="weeklyReport"
							aria-labelledby="settings-weekly"
							aria-describedby="settings-weekly-help"
						/>
					</SettingsSection.Control>
				</SettingsSection.Row>
				<SettingsSection.Save>Save notifications</SettingsSection.Save>
			</SettingsSection.Form>
		</SettingsSection>
	),
	membersTable: () => (
		<SettingsSection save="none">
			<SettingsSection.Header>
				<SettingsSection.Title>Members</SettingsSection.Title>
				<SettingsSection.Actions>
					<Button size="sm" variant="outline">
						Invite member
					</Button>
				</SettingsSection.Actions>
				<SettingsSection.Description>
					People who can see and edit this team's monitors.
				</SettingsSection.Description>
			</SettingsSection.Header>
			<SettingsSection.Card>
				<Table.Container>
					<Table aria-label="Members">
						<Table.Header>
							<Table.Row>
								<Table.Column>Email</Table.Column>
								<Table.Column>Role</Table.Column>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{MEMBERS.map((member) => (
								<Table.Row key={member.email}>
									<Table.Cell>{member.email}</Table.Cell>
									<Table.Cell>{member.role}</Table.Cell>
								</Table.Row>
							))}
						</Table.Body>
					</Table>
				</Table.Container>
			</SettingsSection.Card>
		</SettingsSection>
	),
	headingBeside: () => (
		<SettingsSection save="none" heading="beside">
			<SettingsSection.Header>
				<SettingsSection.Title>Billing</SettingsSection.Title>
				<SettingsSection.Description>Your plan and how you pay for it.</SettingsSection.Description>
			</SettingsSection.Header>
			<SettingsSection.Card>
				<SettingsSection.Row layout="action">
					<SettingsSection.Label>Subscription & payments</SettingsSection.Label>
					<SettingsSection.Help>
						Change your plan, update the card on file and download invoices.
					</SettingsSection.Help>
					<SettingsSection.Control>
						<LinkButton href="/settings/billing" size="sm" variant="outline">
							Open billing portal
						</LinkButton>
					</SettingsSection.Control>
				</SettingsSection.Row>
				<SettingsSection.Row layout="action-below">
					<SettingsSection.Label>Cancel subscription</SettingsSection.Label>
					<SettingsSection.Help>
						Your monitors keep running until the end of the billing period, then stop. Invoices stay
						available in the billing portal.
					</SettingsSection.Help>
					<SettingsSection.Control>
						<Button size="sm" variant="outline" color="danger">
							Cancel subscription
						</Button>
					</SettingsSection.Control>
				</SettingsSection.Row>
			</SettingsSection.Card>
		</SettingsSection>
	),
} satisfies Stories;
