/**
 * One signed-in device in the list: this one, another that can be signed out, one left unused for
 * weeks, and one whose browser says nothing the server recognizes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { Badge, Button } from "@sdxc/ui";
import { SettingsSection } from "@sdxc/ui/app";

import type { SessionItem as SessionItemTypes } from "~/resources/components/session-item";

import { STORY_CONTEXT } from "~/app/test/stories";
import { SessionItem } from "~/resources/components/session-item";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The words every row shares. */
const LABELS: SessionItemTypes.Labels = {
	stale: t("sessions.stale"),
	device: {
		desktop: t("sessions.device.desktop"),
		mobile: t("sessions.device.mobile"),
		tablet: t("sessions.device.tablet"),
		unknown: t("sessions.device.unknown"),
	},
};

/** Another device, used a few hours ago. */
const PHONE: SessionItemTypes.Session = {
	deviceType: "mobile",
	name: t("sessions.name", { browser: "Safari", os: "iOS" }),
	facts: ["Reader", "203.0.113.24"],
	active: t("sessions.active", { when: "3 hours ago" }),
	isStale: false,
};

/** The row in its card, with the button that ends the session unless it is this one. */
function Device(handle: Handle<{ session: SessionItemTypes.Session; current?: boolean }>) {
	return () => (
		<SettingsSection save="none">
			<SettingsSection.Card role="list">
				<SessionItem session={handle.props.session} labels={LABELS}>
					{!handle.props.current && (
						<Button color="neutral" variant="surface" size="sm">
							{t("sessions.actions.revoke")}
						</Button>
					)}
				</SessionItem>
			</SettingsSection.Card>
		</SettingsSection>
	);
}

export default {
	current: () => (
		<Device
			current
			session={{
				...PHONE,
				deviceType: "desktop",
				name: t("sessions.name", { browser: "Chrome", os: "macOS" }),
				active: (
					<Badge color="success" variant="secondary">
						{t("sessions.current")}
					</Badge>
				),
			}}
		/>
	),
	other: () => <Device session={PHONE} />,
	inactive: () => (
		<Device
			session={{
				...PHONE,
				deviceType: "tablet",
				name: t("sessions.name", { browser: "Safari", os: "iPadOS" }),
				active: t("sessions.active", { when: "3 weeks ago" }),
				isStale: true,
			}}
		/>
	),
	unknownDevice: () => (
		<Device
			session={{
				...PHONE,
				deviceType: "unknown",
				name: t("sessions.name", { browser: "Unknown", os: "Unknown" }),
				facts: ["2001:db8:85a3:8d3:1319:8a2e:370:7348"],
			}}
		/>
	),
} satisfies Stories;
