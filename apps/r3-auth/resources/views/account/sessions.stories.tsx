/**
 * Where a person is signed in: this browser among other devices, this browser alone, and no session
 * left to list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { formatRelative } from "@sdxc/dates";

import { STORY_CONTEXT, STORY_NOW } from "~/app/test/stories";
import SessionsView from "~/resources/views/account/sessions";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

/** A day in milliseconds, for the dates around the moment of the story. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** The words every state shares. */
const PAGE = {
	labels: {
		current: t("sessions.current"),
		others: t("sessions.others"),
		alone: t("sessions.alone"),
		empty: t("sessions.empty"),
		stale: t("sessions.stale"),
		device: {
			desktop: t("sessions.device.desktop"),
			mobile: t("sessions.device.mobile"),
			tablet: t("sessions.device.tablet"),
			unknown: t("sessions.device.unknown"),
		},
		revoke: t("sessions.actions.revoke"),
		revokeAll: t("sessions.actions.revokeAll"),
	},
	revokeAll: {
		title: t("sessions.confirm.revokeAll.title"),
		description: t("sessions.confirm.revokeAll.description"),
		confirm: t("sessions.confirm.revokeAll.confirm"),
		cancel: t("sessions.confirm.cancel"),
	},
};

/** The sentences a session gets for its device and for how many days ago it was used. */
function describeDevice(browser: string, os: string, daysAgo: number) {
	let device = t("sessions.name", { browser, os });
	let used = new Date(STORY_NOW.getTime() - daysAgo * DAY_MS);
	return {
		name: device,
		active: t("sessions.active", { when: formatRelative(used, { locale: "en", now: STORY_NOW }) }),
		confirmation: {
			title: t("sessions.confirm.revoke.title"),
			description: t("sessions.confirm.revoke.description", { device }),
			confirm: t("sessions.confirm.revoke.confirm"),
			cancel: t("sessions.confirm.cancel"),
		},
	};
}

/** The browser reading the page. */
const CURRENT = {
	...describeDevice("Safari", "macOS", 0),
	id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e61",
	deviceType: "desktop" as const,
	facts: ["Auth", "192.0.2.10"],
	isStale: false,
};

export default {
	severalDevices: () => (
		<SessionsView
			{...PAGE}
			current={CURRENT}
			others={[
				{
					...describeDevice("Safari", "iOS", 0.25),
					id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e62",
					deviceType: "mobile",
					facts: ["Reader", "192.0.2.24"],
					isStale: false,
				},
				{
					...describeDevice("Chrome", "Android", 3),
					id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e63",
					deviceType: "tablet",
					facts: ["Reader", "2001:db8:85a3:8d3:1319:8a2e:370:7348"],
					isStale: false,
				},
				{
					...describeDevice("Unknown", "Unknown", 40),
					id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e64",
					deviceType: "unknown",
					facts: [],
					isStale: true,
				},
			]}
		/>
	),
	onlyThisBrowser: () => <SessionsView {...PAGE} current={CURRENT} others={[]} />,
	none: () => <SessionsView {...PAGE} current={null} others={[]} />,
} satisfies Stories;
