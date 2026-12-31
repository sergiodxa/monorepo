/**
 * A settings area: one section open beside the nav, and the settings root, which a phone shows as
 * the nav alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { Input } from "../components/input.js";

import { SettingsLayout } from "./settings-layout.js";
import { SettingsSection } from "./settings-section.js";

/** The settings area's sections, grouped as the nav lists them. */
const NAV = [
	{ label: "Workspace", items: ["General", "Monitors", "Status pages", "Members", "Billing"] },
	{ label: "Account", items: ["Profile", "Notifications"] },
];

/** The nav, marking the section being shown. */
function SettingsNav(handle: Handle<{ current?: string }>) {
	return () => (
		<SettingsLayout.Nav aria-label="Settings">
			{NAV.map((group) => (
				<SettingsLayout.Group key={group.label}>
					<SettingsLayout.GroupLabel>{group.label}</SettingsLayout.GroupLabel>
					{group.items.map((item) => (
						<SettingsLayout.Item
							key={item}
							href={`/settings/${item.toLowerCase().replace(" ", "-")}`}
							current={item === handle.props.current}
						>
							{item}
						</SettingsLayout.Item>
					))}
				</SettingsLayout.Group>
			))}
		</SettingsLayout.Nav>
	);
}

/** The Monitors section both pages show on a wide container. */
function MonitorDefaults(_handle: Handle) {
	return () => (
		<SettingsLayout.Content>
			<SettingsLayout.Back href="/settings">Settings</SettingsLayout.Back>
			<SettingsSection>
				<SettingsSection.Header>
					<SettingsSection.Title>Monitor defaults</SettingsSection.Title>
					<SettingsSection.Description>
						Applied to every monitor you create from now on.
					</SettingsSection.Description>
				</SettingsSection.Header>
				<SettingsSection.Form action="?">
					<SettingsSection.Row>
						<SettingsSection.Label for="layout-email">Alert email</SettingsSection.Label>
						<SettingsSection.Help>Where down alerts go.</SettingsSection.Help>
						<SettingsSection.Control>
							<Input
								id="layout-email"
								name="alertEmail"
								type="email"
								defaultValue="oncall@acme.dev"
							/>
						</SettingsSection.Control>
					</SettingsSection.Row>
					<SettingsSection.Row>
						<SettingsSection.Label for="layout-regions">Regions</SettingsSection.Label>
						<SettingsSection.Help>Each check runs from every region you pick.</SettingsSection.Help>
						<SettingsSection.Control>
							<Input id="layout-regions" name="regions" defaultValue="Frankfurt, Iowa, Sydney" />
						</SettingsSection.Control>
					</SettingsSection.Row>
					<SettingsSection.Footer>
						<SettingsSection.Save>Save defaults</SettingsSection.Save>
					</SettingsSection.Footer>
				</SettingsSection.Form>
			</SettingsSection>
		</SettingsLayout.Content>
	);
}

export default {
	section: () => (
		<SettingsLayout>
			<SettingsNav current="Monitors" />
			<MonitorDefaults />
		</SettingsLayout>
	),
	index: () => (
		<SettingsLayout page="index">
			<SettingsNav />
			<MonitorDefaults />
		</SettingsLayout>
	),
} satisfies Stories;
