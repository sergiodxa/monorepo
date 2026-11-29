/**
 * Live preview for `SettingsSection`: an uptime app's monitor defaults, typed inputs that
 * save explicitly from the section's own footer, beside its notifications, switches that
 * save the moment they flip, and its members, a table that saves nothing with "Invite member"
 * beside the title, and its billing, action rows whose button opens the portal at the row's
 * end or sits under a longer warning. One section never mixes the two ways of saving.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { vstack } from "@sdxc/u/layout";
import { is } from "@sdxc/u/size";
import { Button, Input, LinkButton, Select, Switch } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app/settings-section";
import { Table } from "@sdxc/ui/app/table";

/** The team's members as the Members section lists them. */
const MEMBERS = [
	{ email: "ada@acme.dev", role: "Owner" },
	{ email: "grace@acme.dev", role: "Admin" },
	{ email: "linus@acme.dev", role: "Member" },
];

/** The source the page shows, matching the markup below apart from element ids. */
const CODE = `<SettingsSection save="explicit">
	<SettingsSection.Header>
		<SettingsSection.Title>Monitor defaults</SettingsSection.Title>
		<SettingsSection.Description>Applied to every monitor you create from now on.</SettingsSection.Description>
	</SettingsSection.Header>
	<SettingsSection.Form action="/settings/monitors">
		<SettingsSection.Row>
			<SettingsSection.Label for="interval">Check interval</SettingsSection.Label>
			<SettingsSection.Help>How often each URL is requested.</SettingsSection.Help>
			<SettingsSection.Control>
				<Select id="interval" name="interval">
					<Select.Option value="30">Every 30 seconds</Select.Option>
					<Select.Option value="60" selected>Every minute</Select.Option>
				</Select>
			</SettingsSection.Control>
		</SettingsSection.Row>
		<SettingsSection.Row layout="stacked">
			<SettingsSection.Label for="alert-email">Alert email</SettingsSection.Label>
			<SettingsSection.Control>
				<Input id="alert-email" name="alertEmail" type="email" defaultValue="oncall@acme.dev" />
			</SettingsSection.Control>
		</SettingsSection.Row>
		<SettingsSection.Footer>
			<SettingsSection.Save>Save defaults</SettingsSection.Save>
		</SettingsSection.Footer>
	</SettingsSection.Form>
</SettingsSection>

<SettingsSection save="instant">
	<SettingsSection.Header>
		<SettingsSection.Title>Notifications</SettingsSection.Title>
		<SettingsSection.Description>Each change saves as soon as you flip it.</SettingsSection.Description>
	</SettingsSection.Header>
	<SettingsSection.Form action="/settings/notifications">
		<SettingsSection.Row layout="inline-switch">
			<SettingsSection.Label id="weekly">Weekly uptime report</SettingsSection.Label>
			<SettingsSection.Help id="weekly-help">Sent on Monday at 9:00 in your time zone.</SettingsSection.Help>
			<SettingsSection.Control>
				<Switch name="weeklyReport" aria-labelledby="weekly" aria-describedby="weekly-help" />
			</SettingsSection.Control>
		</SettingsSection.Row>
		<SettingsSection.Save>Save notifications</SettingsSection.Save>
	</SettingsSection.Form>
</SettingsSection>

<SettingsSection save="none">
	<SettingsSection.Header>
		<SettingsSection.Title>Members</SettingsSection.Title>
		<SettingsSection.Actions><Button size="sm" variant="outline">Invite member</Button></SettingsSection.Actions>
		<SettingsSection.Description>People who can see and edit this team's monitors.</SettingsSection.Description>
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

<SettingsSection save="none">
	<SettingsSection.Header>
		<SettingsSection.Title>Billing</SettingsSection.Title>
	</SettingsSection.Header>
	<SettingsSection.Card>
		<SettingsSection.Row layout="action">
			<SettingsSection.Label>Subscription & payments</SettingsSection.Label>
			<SettingsSection.Help>Change your plan, update the card on file and download invoices.</SettingsSection.Help>
			<SettingsSection.Control>
				<LinkButton href="/billing/portal" size="sm" variant="outline">Open billing portal</LinkButton>
			</SettingsSection.Control>
		</SettingsSection.Row>
		<SettingsSection.Row layout="action-below">
			<SettingsSection.Label>Cancel subscription</SettingsSection.Label>
			<SettingsSection.Help>Your monitors keep running until the end of the billing period, then stop.</SettingsSection.Help>
			<SettingsSection.Control>
				<Button size="sm" variant="outline" color="danger">Cancel subscription</Button>
			</SettingsSection.Control>
		</SettingsSection.Row>
	</SettingsSection.Card>
</SettingsSection>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[vstack({ gap: 10, align: "stretch" }), is("100%")]}>
			<SettingsSection save="explicit">
				<SettingsSection.Header>
					<SettingsSection.Title>Monitor defaults</SettingsSection.Title>
					<SettingsSection.Description>
						Applied to every monitor you create from now on.
					</SettingsSection.Description>
				</SettingsSection.Header>
				<SettingsSection.Form action="/examples/settings/monitors">
					<SettingsSection.Row>
						<SettingsSection.Label for="preview-settings-interval">
							Check interval
						</SettingsSection.Label>
						<SettingsSection.Help>How often each URL is requested.</SettingsSection.Help>
						<SettingsSection.Control>
							<Select id="preview-settings-interval" name="interval">
								<Select.Option value="30">Every 30 seconds</Select.Option>
								<Select.Option value="60" selected>
									Every minute
								</Select.Option>
								<Select.Option value="300">Every 5 minutes</Select.Option>
							</Select>
						</SettingsSection.Control>
					</SettingsSection.Row>
					<SettingsSection.Row>
						<SettingsSection.Label for="preview-settings-timeout">Timeout</SettingsSection.Label>
						<SettingsSection.Help>A check slower than this counts as down.</SettingsSection.Help>
						<SettingsSection.Control>
							<Input
								id="preview-settings-timeout"
								name="timeoutMs"
								type="number"
								defaultValue="10000"
							/>
						</SettingsSection.Control>
					</SettingsSection.Row>
					<SettingsSection.Row layout="stacked">
						<SettingsSection.Label for="preview-settings-email">Alert email</SettingsSection.Label>
						<SettingsSection.Control>
							<Input
								id="preview-settings-email"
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

			<SettingsSection save="instant">
				<SettingsSection.Header>
					<SettingsSection.Title>Notifications</SettingsSection.Title>
					<SettingsSection.Description>
						Each change saves as soon as you flip it.
					</SettingsSection.Description>
				</SettingsSection.Header>
				<SettingsSection.Form action="/examples/settings/notifications">
					<SettingsSection.Row layout="inline-switch">
						<SettingsSection.Label id="preview-settings-down">
							Email me when a monitor goes down
						</SettingsSection.Label>
						<SettingsSection.Control>
							<Switch name="emailOnDown" aria-labelledby="preview-settings-down" checked />
						</SettingsSection.Control>
					</SettingsSection.Row>
					<SettingsSection.Row layout="inline-switch">
						<SettingsSection.Label id="preview-settings-weekly">
							Weekly uptime report
						</SettingsSection.Label>
						<SettingsSection.Help id="preview-settings-weekly-help">
							Sent on Monday at 9:00 in your time zone.
						</SettingsSection.Help>
						<SettingsSection.Control>
							<Switch
								name="weeklyReport"
								aria-labelledby="preview-settings-weekly"
								aria-describedby="preview-settings-weekly-help"
							/>
						</SettingsSection.Control>
					</SettingsSection.Row>
					<SettingsSection.Save>Save notifications</SettingsSection.Save>
				</SettingsSection.Form>
			</SettingsSection>

			<SettingsSection save="none">
				<SettingsSection.Header>
					<SettingsSection.Title>Members</SettingsSection.Title>
					<SettingsSection.Actions>
						<Button type="button" size="sm" variant="outline">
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

			<SettingsSection save="none">
				<SettingsSection.Header>
					<SettingsSection.Title>Billing</SettingsSection.Title>
					<SettingsSection.Description>
						Your plan and how you pay for it.
					</SettingsSection.Description>
				</SettingsSection.Header>
				<SettingsSection.Card>
					<SettingsSection.Row layout="action">
						<SettingsSection.Label>Subscription & payments</SettingsSection.Label>
						<SettingsSection.Help>
							Change your plan, update the card on file and download invoices.
						</SettingsSection.Help>
						<SettingsSection.Control>
							<LinkButton href="/examples/settings/billing" size="sm" variant="outline">
								Open billing portal
							</LinkButton>
						</SettingsSection.Control>
					</SettingsSection.Row>
					<SettingsSection.Row layout="action-below">
						<SettingsSection.Label>Cancel subscription</SettingsSection.Label>
						<SettingsSection.Help>
							Your monitors keep running until the end of the billing period, then stop. Invoices
							stay available in the billing portal.
						</SettingsSection.Help>
						<SettingsSection.Control>
							<Button type="button" size="sm" variant="outline" color="danger">
								Cancel subscription
							</Button>
						</SettingsSection.Control>
					</SettingsSection.Row>
				</SettingsSection.Card>
			</SettingsSection>
		</div>
	),
};
