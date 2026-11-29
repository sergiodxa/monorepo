/**
 * Pulse's settings, shown in the swapped settings panel: General with an explicit Save and
 * the danger zone last, Notifications with switches that save as they flip beside an explicit
 * escalation form, and Billing behind the owner-only permission state.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { LockIcon } from "@sdxc/icons";
import { vstack } from "@sdxc/u/layout";
import { minIs } from "@sdxc/u/size";
import { Confirm, Group, HeadingScope, Input, Select, Switch } from "@sdxc/ui";
import { DangerZone } from "@sdxc/ui/app/danger-zone";
import { Empty } from "@sdxc/ui/app/empty";
import { PageHeader } from "@sdxc/ui/app/page-header";
import { SettingsLayout } from "@sdxc/ui/app/settings-layout";

import type { DemoAppRequest } from "~/resources/views/demo-apps";

import { DemoSettingRow, DemoSettingsSection } from "~/resources/components/demo-settings";

import type { PulseSettingsSection } from "./shell";

import { actionHref, href } from "./data";
import { COPY, SETTINGS_LABELS } from "./labels";

/** The workspace slug the delete confirmation asks the visitor to type. */
export const WORKSPACE_SLUG = "northwind";

/** The time zones the general section offers. */
const TIME_ZONES = ["UTC", "Europe/Berlin", "America/New_York", "Asia/Singapore"] as const;

/** The general section: the workspace form with its own Save, then the danger zone. */
function General() {
	return () => {
		let copy = COPY.settings.general;
		return (
			<div mix={[vstack({ gap: 8, align: "stretch" }), minIs(0)]}>
				<DemoSettingsSection
					title={copy.section}
					description={copy.sectionDescription}
					save="explicit"
					form={{ action: actionHref("settings") }}
					saveLabel={copy.save}
				>
					<DemoSettingRow label={copy.name} htmlFor="pulse-settings-name">
						<Input id="pulse-settings-name" name="name" defaultValue={COPY.workspace} required />
					</DemoSettingRow>
					<DemoSettingRow
						label={copy.slug}
						description={copy.slugHint}
						htmlFor="pulse-settings-slug"
					>
						<Group>
							<Group.Text id="pulse-settings-slug-prefix" htmlFor="pulse-settings-slug">
								{copy.slugPrefix}
							</Group.Text>
							<Input
								id="pulse-settings-slug"
								name="slug"
								defaultValue={WORKSPACE_SLUG}
								aria-label={copy.slug}
								aria-describedby="pulse-settings-slug-prefix"
								required
							/>
						</Group>
					</DemoSettingRow>
					<DemoSettingRow label={copy.timezone} htmlFor="pulse-settings-timezone">
						<Select id="pulse-settings-timezone" name="timezone">
							{TIME_ZONES.map((zone) => (
								<Select.Option key={zone} value={zone} selected={zone === "Europe/Berlin"}>
									{zone}
								</Select.Option>
							))}
						</Select>
					</DemoSettingRow>
				</DemoSettingsSection>
				<DangerZone>
					<DangerZone.Title>{copy.danger}</DangerZone.Title>
					<DangerZone.Card>
						<DangerZone.Action>
							<DangerZone.ActionTitle>{copy.transferTitle}</DangerZone.ActionTitle>
							<DangerZone.ActionDescription>
								{copy.transferDescription}
							</DangerZone.ActionDescription>
							<DangerZone.Trigger commandfor="pulse-settings-transfer">
								{copy.transferButton}
							</DangerZone.Trigger>
							<Confirm id="pulse-settings-transfer">
								<Confirm.Form action={actionHref("settings/transfer")}>
									<Confirm.Header>
										<Confirm.Title>{copy.transferConfirmTitle}</Confirm.Title>
										<Confirm.Description>{copy.transferConfirmBody}</Confirm.Description>
									</Confirm.Header>
									<Confirm.Footer>
										<Confirm.Cancel>{copy.cancel}</Confirm.Cancel>
										<Confirm.Action>{copy.transferConfirm}</Confirm.Action>
									</Confirm.Footer>
								</Confirm.Form>
							</Confirm>
						</DangerZone.Action>
						<DangerZone.Action>
							<DangerZone.ActionTitle>{copy.deleteTitle}</DangerZone.ActionTitle>
							<DangerZone.ActionDescription>{copy.deleteDescription}</DangerZone.ActionDescription>
							<DangerZone.Consequences>
								{copy.deleteConsequences.map((consequence) => (
									<li>{consequence}</li>
								))}
							</DangerZone.Consequences>
							<DangerZone.Trigger commandfor="pulse-settings-delete">
								{copy.deleteButton}
							</DangerZone.Trigger>
							<Confirm id="pulse-settings-delete">
								<Confirm.Form action={actionHref("settings/delete")}>
									<Confirm.Header>
										<Confirm.Title>{copy.deleteConfirmTitle}</Confirm.Title>
										<Confirm.Description>{copy.deleteConfirmBody}</Confirm.Description>
									</Confirm.Header>
									<Confirm.Phrase value={WORKSPACE_SLUG} name="confirmation">
										{copy.deleteType}
									</Confirm.Phrase>
									<Confirm.Footer>
										<Confirm.Cancel>{copy.cancel}</Confirm.Cancel>
										<Confirm.Action>{copy.deleteConfirm}</Confirm.Action>
									</Confirm.Footer>
								</Confirm.Form>
							</Confirm>
						</DangerZone.Action>
					</DangerZone.Card>
				</DangerZone>
			</div>
		);
	};
}

/** The notifications section: instant switches, then the explicit escalation form. */
function Notifications() {
	return () => {
		let copy = COPY.settings.notifications;
		return (
			<div mix={[vstack({ gap: 8, align: "stretch" }), minIs(0)]}>
				<DemoSettingsSection
					title={copy.instant}
					description={copy.instantDescription}
					save="instant"
					form={{ action: actionHref("settings/notifications") }}
					saveLabel={copy.saveSwitches}
				>
					<DemoSettingRow layout="inline-switch" label={copy.down} labelId="pulse-alert-down">
						<Switch name="pageOnDown" aria-labelledby="pulse-alert-down" checked />
					</DemoSettingRow>
					<DemoSettingRow
						layout="inline-switch"
						label={copy.degraded}
						labelId="pulse-alert-degraded"
					>
						<Switch name="postOnDegraded" aria-labelledby="pulse-alert-degraded" checked />
					</DemoSettingRow>
					<DemoSettingRow layout="inline-switch" label={copy.deploys} labelId="pulse-alert-deploys">
						<Switch name="postDeploys" aria-labelledby="pulse-alert-deploys" />
					</DemoSettingRow>
					<DemoSettingRow
						layout="inline-switch"
						label={copy.weekly}
						description={copy.weeklyHint}
						labelId="pulse-alert-weekly"
						descriptionId="pulse-alert-weekly-hint"
					>
						<Switch
							name="weeklyReport"
							aria-labelledby="pulse-alert-weekly"
							aria-describedby="pulse-alert-weekly-hint"
							checked
						/>
					</DemoSettingRow>
				</DemoSettingsSection>
				<DemoSettingsSection
					title={copy.escalation}
					description={copy.escalationDescription}
					save="explicit"
					form={{ action: actionHref("settings/escalation") }}
					saveLabel={copy.save}
				>
					<DemoSettingRow label={copy.email} htmlFor="pulse-escalation-email">
						<Input
							id="pulse-escalation-email"
							name="email"
							type="email"
							defaultValue="oncall@northwind.dev"
							required
						/>
					</DemoSettingRow>
					<DemoSettingRow label={copy.after} htmlFor="pulse-escalation-after">
						<Select id="pulse-escalation-after" name="after">
							{Object.entries(copy.afterOptions).map(([value, label]) => (
								<Select.Option key={value} value={value} selected={value === "15"}>
									{label}
								</Select.Option>
							))}
						</Select>
					</DemoSettingRow>
				</DemoSettingsSection>
			</div>
		);
	};
}

/** The billing section, which only owners may see: a permission state naming who can help. */
function Billing() {
	return () => (
		<Empty kind="permission" size="compact">
			<Empty.Icon>
				<LockIcon />
			</Empty.Icon>
			<Empty.Title>{COPY.settings.billing.permission}</Empty.Title>
			<Empty.Description>{COPY.settings.billing.permissionHint}</Empty.Description>
		</Empty>
	);
}

namespace Settings {
	export interface Props {
		request: DemoAppRequest;
		section: PulseSettingsSection;
	}
}

/** A settings screen's content, under the frame's settings panel. */
export default function Settings(handle: Handle<Settings.Props>) {
	return () => {
		let { section } = handle.props;
		let copy = COPY.settings[section];
		return (
			<div mix={[vstack({ gap: 5, align: "stretch" }), minIs(0)]}>
				<PageHeader>
					<PageHeader.Title>{copy.title}</PageHeader.Title>
					<PageHeader.Description>{copy.description}</PageHeader.Description>
				</PageHeader>
				<SettingsLayout>
					<SettingsLayout.Content>
						<SettingsLayout.Back href={href("settings")}>
							{SETTINGS_LABELS.back}
						</SettingsLayout.Back>
						<HeadingScope level={2}>
							{section === "general" ? <General /> : null}
							{section === "notifications" ? <Notifications /> : null}
							{section === "billing" ? <Billing /> : null}
						</HeadingScope>
					</SettingsLayout.Content>
				</SettingsLayout>
			</div>
		);
	};
}
