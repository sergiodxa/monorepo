/**
 * Live preview for `SettingsLayout`: an uptime app's settings, with the section nav on the
 * start side and the Monitors section in the content column. Narrow the pane and the nav
 * gives way to the content and a back link, as it does on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is } from "@sdxc/u/size";
import { Input } from "@sdxc/ui";
import { SettingsLayout } from "@sdxc/ui/app/settings-layout";
import { SettingsSection } from "@sdxc/ui/app/settings-section";

/** The settings area's sections, with Monitors as the one being shown. */
const NAV: ReadonlyArray<{
	label: string;
	items: ReadonlyArray<{ href: string; label: string; current?: boolean }>;
}> = [
	{
		label: "Workspace",
		items: [
			{ href: "#general", label: "General" },
			{ href: "#monitors", label: "Monitors", current: true },
			{ href: "#status-pages", label: "Status pages" },
			{ href: "#members", label: "Members" },
			{ href: "#billing", label: "Billing" },
		],
	},
	{
		label: "Account",
		items: [
			{ href: "#profile", label: "Profile" },
			{ href: "#notifications", label: "Notifications" },
		],
	},
];

/** The source the page shows, matching the markup below apart from element ids. */
const CODE = `<SettingsLayout>
	<SettingsLayout.Nav aria-label="Settings">
		<SettingsLayout.Group>
			<SettingsLayout.GroupLabel>Workspace</SettingsLayout.GroupLabel>
			<SettingsLayout.Item href="/settings/general">General</SettingsLayout.Item>
			<SettingsLayout.Item href="/settings/monitors" current>Monitors</SettingsLayout.Item>
			<SettingsLayout.Item href="/settings/status-pages">Status pages</SettingsLayout.Item>
		</SettingsLayout.Group>
		<SettingsLayout.Group>
			<SettingsLayout.GroupLabel>Account</SettingsLayout.GroupLabel>
			<SettingsLayout.Item href="/settings/profile">Profile</SettingsLayout.Item>
		</SettingsLayout.Group>
	</SettingsLayout.Nav>
	<SettingsLayout.Content>
		<SettingsLayout.Back href="/settings">Settings</SettingsLayout.Back>
		<SettingsSection>
			<SettingsSection.Header>
				<SettingsSection.Title>Monitor defaults</SettingsSection.Title>
				<SettingsSection.Description>Applied to every monitor you create from now on.</SettingsSection.Description>
			</SettingsSection.Header>
			<SettingsSection.Form action="/settings/monitors">
				<SettingsSection.Row>
					<SettingsSection.Label for="alert-email">Alert email</SettingsSection.Label>
					<SettingsSection.Help>Where down alerts go.</SettingsSection.Help>
					<SettingsSection.Control>
						<Input id="alert-email" name="alertEmail" type="email" defaultValue="oncall@acme.dev" />
					</SettingsSection.Control>
				</SettingsSection.Row>
				<SettingsSection.Footer><SettingsSection.Save>Save defaults</SettingsSection.Save></SettingsSection.Footer>
			</SettingsSection.Form>
		</SettingsSection>
	</SettingsLayout.Content>
</SettingsLayout>

// On /settings itself, render the nav alone on a phone:
<SettingsLayout page="index">…</SettingsLayout>`;

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	flush: true,
	viewports: true,
	render: () => (
		<SettingsLayout mix={[is("100%")]}>
			<SettingsLayout.Nav aria-label="Settings">
				{NAV.map((group) => (
					<SettingsLayout.Group>
						<SettingsLayout.GroupLabel>{group.label}</SettingsLayout.GroupLabel>
						{group.items.map((item) => (
							<SettingsLayout.Item href={item.href} current={item.current}>
								{item.label}
							</SettingsLayout.Item>
						))}
					</SettingsLayout.Group>
				))}
			</SettingsLayout.Nav>
			<SettingsLayout.Content>
				<SettingsLayout.Back href="#settings">Settings</SettingsLayout.Back>
				<SettingsSection>
					<SettingsSection.Header>
						<SettingsSection.Title>Monitor defaults</SettingsSection.Title>
						<SettingsSection.Description>
							Applied to every monitor you create from now on.
						</SettingsSection.Description>
					</SettingsSection.Header>
					<SettingsSection.Form action="/examples/settings/monitors">
						<SettingsSection.Row>
							<SettingsSection.Label for="preview-settings-layout-email">
								Alert email
							</SettingsSection.Label>
							<SettingsSection.Help>Where down alerts go.</SettingsSection.Help>
							<SettingsSection.Control>
								<Input
									id="preview-settings-layout-email"
									name="alertEmail"
									type="email"
									defaultValue="oncall@acme.dev"
								/>
							</SettingsSection.Control>
						</SettingsSection.Row>
						<SettingsSection.Row>
							<SettingsSection.Label for="preview-settings-layout-regions">
								Regions
							</SettingsSection.Label>
							<SettingsSection.Help>
								Each check runs from every region you pick.
							</SettingsSection.Help>
							<SettingsSection.Control>
								<Input
									id="preview-settings-layout-regions"
									name="regions"
									defaultValue="Frankfurt, Iowa, Sydney"
								/>
							</SettingsSection.Control>
						</SettingsSection.Row>
						<SettingsSection.Footer>
							<SettingsSection.Save>Save defaults</SettingsSection.Save>
						</SettingsSection.Footer>
					</SettingsSection.Form>
				</SettingsSection>
			</SettingsLayout.Content>
		</SettingsLayout>
	),
};
