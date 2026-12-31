/**
 * How the reader is reached, when they are left alone, and which browsers are registered:
 * three sections, one per form, each saving on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { iife } from "@sdxc/iife";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { p } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Alert, Button, Checkbox, Select, Text } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app/settings-section";

import type { UserStore } from "~/app/models/user-store";
import type { SectionNote as SectionNoteView } from "~/resources/views/settings/section-note";

import { shortDate } from "~/app/http/controllers/timeline-entries";
import {
	EMAIL_FIELD,
	PUSH_FIELD,
	QUIET_ENABLED_FIELD,
	QUIET_FROM_FIELD,
	QUIET_TO_FIELD,
} from "~/app/http/fields";
import { PushRegistration } from "~/resources/components/push-registration";
import { SETTINGS_ANCHORS, SettingsNote } from "~/resources/components/settings-area";
import SectionNote from "~/resources/views/settings/section-note";
import routes from "~/routes/web";

/** Ties the push switch to the row naming it. */
const PUSH_ID = "settings-push";

/** Ties the email switch to the row naming it. */
const EMAIL_ID = "settings-email";

/** Ties the quiet-hours switch to the row naming it. */
const QUIET_ENABLED_ID = "settings-quiet-enabled";

/** Ties the quiet-hours selects to the switch above them. */
const QUIET_FROM_ID = "settings-quiet-from";

/** Ties the closing hour to its own label, beside the opening one. */
const QUIET_TO_ID = "settings-quiet-to";

/** Every hour of the day, which is the whole of what a quiet window is chosen from. */
const HOURS = Array.from({ length: 24 }, (_unused, hour) => hour);

export namespace NotificationsSections {
	export interface Props {
		intl: I18n;
		locale: string;
		/** The moment the page is rendered at, which each delivery is dated against. */
		now: number;
		/** What the reader's own object holds about all of this. */
		notifications: UserStore.Notifications;
		/** What the last submission did, filed under the section it came from. */
		notes: {
			channels: SectionNoteView.Note | null;
			quiet: SectionNoteView.Note | null;
			devices: SectionNoteView.Note | null;
		};
		/** The key a browser registers for push with. */
		vapidPublicKey: string;
	}
}

/**
 * Renders the three sections. A reader with feeds picked and no channel on is the one failure
 * this surface exists to prevent, so it is said here.
 */
export default function NotificationsSections(handle: Handle<NotificationsSections.Props>) {
	return () => {
		let { intl, locale, notes, notifications, now, vapidPublicKey } = handle.props;

		let emailHint = iife(() => {
			if (!notifications.emailAllowed) return intl.t("notifications.channels.emailLocked");
			if (notifications.address)
				return intl.t("notifications.channels.emailHint", {
					address: notifications.address,
				});
			return intl.t("notifications.channels.emailUnknown");
		});
		let hourOptions = (selected: number) =>
			HOURS.map((hour) => (
				<Select.Option key={hour} value={String(hour)} selected={hour === selected}>
					{intl.t("notifications.quiet.hour", { hour })}
				</Select.Option>
			));

		return (
			<>
				<SettingsSection id={SETTINGS_ANCHORS.notifications} save="explicit">
					<SettingsSection.Header>
						<SettingsSection.Title>{intl.t("notifications.legend")}</SettingsSection.Title>
						<SettingsSection.Description>
							{intl.t("notifications.description")}
						</SettingsSection.Description>
					</SettingsSection.Header>
					<SettingsSection.Form action={routes.notifications.channels.href()}>
						<SectionNote note={notes.channels} />

						{notifications.feeds === 0 && (
							<div mix={[p(4)]}>
								<Text mix={[text("sm"), fg("neutral.muted")]}>
									{intl.t("notifications.noFeeds")}
								</Text>
							</div>
						)}

						{/**
						 * A reader can end up with feeds picked and nothing to be reached on, believing they
						 * configured something. The object's own event finds them; this is what prevents it.
						 */}
						{notifications.feeds > 0 && !notifications.push && !notifications.email && (
							<SettingsNote color="warning">
								<Alert.Description>{intl.t("notifications.noChannel")}</Alert.Description>
							</SettingsNote>
						)}

						<SettingsSection.Row layout="inline-switch">
							<SettingsSection.Label for={PUSH_ID}>
								{intl.t("notifications.channels.push")}
							</SettingsSection.Label>
							<SettingsSection.Help>
								{intl.t("notifications.channels.pushHint")}
							</SettingsSection.Help>
							<SettingsSection.Control>
								<Checkbox id={PUSH_ID} name={PUSH_FIELD} defaultChecked={notifications.push} />
							</SettingsSection.Control>
						</SettingsSection.Row>

						<SettingsSection.Row layout="inline-switch">
							<SettingsSection.Label for={EMAIL_ID}>
								{intl.t("notifications.channels.email")}
							</SettingsSection.Label>
							<SettingsSection.Help>{emailHint}</SettingsSection.Help>
							<SettingsSection.Control>
								<Checkbox
									id={EMAIL_ID}
									name={EMAIL_FIELD}
									defaultChecked={notifications.email}
									disabled={!notifications.emailAllowed}
								/>
							</SettingsSection.Control>
						</SettingsSection.Row>
						<SettingsSection.Footer>
							<SettingsSection.Save>{intl.t("notifications.channels.save")}</SettingsSection.Save>
						</SettingsSection.Footer>
					</SettingsSection.Form>
				</SettingsSection>

				<SettingsSection id="quiet-hours" save="explicit">
					<SettingsSection.Header>
						<SettingsSection.Title>{intl.t("notifications.quiet.legend")}</SettingsSection.Title>
						<SettingsSection.Description>
							{intl.t("notifications.quiet.description")}
						</SettingsSection.Description>
					</SettingsSection.Header>
					<SettingsSection.Form action={routes.notifications.quietHours.href()}>
						<SectionNote note={notes.quiet} />

						<SettingsSection.Row layout="inline-switch">
							<SettingsSection.Label for={QUIET_ENABLED_ID}>
								{intl.t("notifications.quiet.enabled")}
							</SettingsSection.Label>
							<SettingsSection.Control>
								<Checkbox
									id={QUIET_ENABLED_ID}
									name={QUIET_ENABLED_FIELD}
									defaultChecked={notifications.quietHours}
								/>
							</SettingsSection.Control>
						</SettingsSection.Row>

						<SettingsSection.Row>
							<SettingsSection.Label for={QUIET_FROM_ID}>
								{intl.t("notifications.quiet.from")}
							</SettingsSection.Label>
							<SettingsSection.Control>
								<Select id={QUIET_FROM_ID} name={QUIET_FROM_FIELD}>
									{hourOptions(notifications.quietFrom)}
								</Select>
							</SettingsSection.Control>
						</SettingsSection.Row>

						<SettingsSection.Row>
							<SettingsSection.Label for={QUIET_TO_ID}>
								{intl.t("notifications.quiet.to")}
							</SettingsSection.Label>
							<SettingsSection.Control>
								<Select id={QUIET_TO_ID} name={QUIET_TO_FIELD}>
									{hourOptions(notifications.quietTo)}
								</Select>
							</SettingsSection.Control>
						</SettingsSection.Row>
						<SettingsSection.Footer>
							<SettingsSection.Save>{intl.t("notifications.quiet.save")}</SettingsSection.Save>
							<Text mix={[text("xs"), fg("neutral.muted")]}>
								{intl.t("notifications.quiet.zone", { zone: notifications.timeZone })}
							</Text>
						</SettingsSection.Footer>
					</SettingsSection.Form>
				</SettingsSection>

				<div mix={[vstack({ gap: 3, align: "stretch" })]}>
					<SettingsSection id="devices" save="instant">
						<SettingsSection.Header>
							<SettingsSection.Title>
								{intl.t("notifications.devices.legend")}
							</SettingsSection.Title>
							<SettingsSection.Description>
								{intl.t("notifications.devices.description")}
							</SettingsSection.Description>
						</SettingsSection.Header>
						<SettingsSection.Card>
							<SectionNote note={notes.devices} />

							{notifications.devices.length === 0 ? (
								<div mix={[p(4)]}>
									<Text mix={[text("sm"), fg("neutral.muted")]}>
										{intl.t("notifications.devices.none")}
									</Text>
								</div>
							) : (
								notifications.devices.map((device) => (
									<SettingsSection.Row key={device.id} layout="inline-switch">
										<SettingsSection.Label>
											{device.userAgent ?? device.service}
										</SettingsSection.Label>
										<SettingsSection.Help>
											{device.lastDeliveredAt === null
												? intl.t("notifications.devices.never")
												: intl.t("notifications.devices.delivered", {
														date: shortDate(device.lastDeliveredAt, locale, now),
													})}
										</SettingsSection.Help>
										<SettingsSection.Control>
											{/**
											 * A method override rather than a `DELETE` a form cannot send, which is how
											 * every other revocation on this app's surface reaches its route.
											 */}
											<form
												method="post"
												action={routes.notifications.forget.href({ deviceId: device.id })}
											>
												<input type="hidden" name="_method" value="DELETE" />

												<Button type="submit" size="sm" color="neutral" variant="outline">
													{intl.t("notifications.devices.forget")}
												</Button>
											</form>
										</SettingsSection.Control>
									</SettingsSection.Row>
								))
							)}
						</SettingsSection.Card>
					</SettingsSection>

					{/**
					 * The zone and the endpoint are both things only a browser knows, so this is where
					 * they are asked for. It draws only the button that asks for permission, and a
					 * browser running no script never sees it and never registers a device.
					 */}
					<PushRegistration
						worker="/sw.js"
						devices={routes.notifications.devices.href()}
						timeZone={routes.notifications.timeZone.href()}
						vapidPublicKey={vapidPublicKey}
						storedTimeZone={notifications.timeZone}
						enabled={notifications.push}
						allow={intl.t("notifications.devices.allow")}
					/>
				</div>
			</>
		);
	};
}
