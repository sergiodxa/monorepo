/**
 * The profile: a settled account, a new one with everything still to do, an administrator's while
 * someone gets in with the backup address, and a picture that was refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { formatMoment } from "~/app/http/view-models/two-step";
import { accountNumber } from "~/app/services/account-number";
import { describeLocale, describeTimeZone } from "~/app/services/regional-preferences";
import { STORY_CONTEXT, STORY_NOW, STORY_PICTURE } from "~/app/test/stories";
import ProfileView from "~/resources/views/account/profile";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

/** A day in milliseconds, for the dates around the moment of the story. */
const DAY_MS = 24 * 60 * 60 * 1000;

/** What the page says about an address whose owner confirmed it. */
const VERIFIED = {
	verified: true,
	badge: t("profile.view.emailVerification.verified"),
	title: t("profile.view.emailVerification.title"),
	description: t("profile.view.emailVerification.description"),
	action: t("profile.view.emailVerification.action"),
	actionHref: "/account/verify-email/resend",
	notice: null,
};

/** A settled account, with the words every state shares. */
const PROFILE = {
	displayName: "Ada Lovelace",
	username: "ada",
	email: "ada@example.com",
	backupEmail: { address: "ada.backup@example.org", recovering: false },
	avatar: STORY_PICTURE,
	letter: "A",
	adminBadge: null,
	locale: describeLocale("en-GB"),
	timezone: describeTimeZone("Europe/London"),
	support: null,
	picture: null,
	accountNumber: accountNumber("0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e51"),
	emailVerification: VERIFIED,
	labels: {
		email: t("profile.view.email"),
		changeEmail: {
			label: t("profile.view.actions.changeEmail"),
			name: t("profile.view.actions.changeEmailName"),
		},
		backupEmail: {
			label: t("profile.view.backupEmail.label"),
			none: t("profile.view.backupEmail.none"),
			recovering: t("profile.view.backupEmail.recovering"),
			add: t("profile.view.backupEmail.add"),
			addName: t("profile.view.backupEmail.addName"),
			manage: t("profile.view.backupEmail.manage"),
			manageName: t("profile.view.backupEmail.manageName"),
		},
		locale: t("profile.view.locale"),
		timezone: t("profile.view.timezone"),
		notSet: t("profile.view.notSet"),
		download: {
			title: t("profile.view.download.title"),
			description: t("profile.view.download.description"),
			action: t("profile.view.download.action"),
		},
		delete: {
			title: t("profile.view.delete.title"),
			description: t("profile.view.delete.description"),
			action: t("profile.view.delete.action"),
		},
		accountNumber: {
			label: t("profile.view.accountNumber.label"),
			copy: t("profile.view.accountNumber.copy"),
			copied: t("profile.view.accountNumber.copied"),
		},
	},
};

export default {
	settled: () => <ProfileView {...PROFILE} />,
	newAccount: () => (
		<ProfileView
			{...PROFILE}
			backupEmail={{ address: null, recovering: false }}
			locale={null}
			timezone={null}
			picture={{
				title: t("picture.waiting.title"),
				description: t("picture.waiting.description"),
				action: null,
			}}
			emailVerification={{
				...VERIFIED,
				verified: false,
				badge: t("profile.view.emailVerification.unverified"),
			}}
		/>
	),
	adminBeingRecovered: () => (
		<ProfileView
			{...PROFILE}
			adminBadge={t("profile.view.admin")}
			backupEmail={{ address: "ada.backup@example.org", recovering: true }}
			support={{
				title: t("support.titles.waiting", { admin: "Grace Hopper", app: "Reader" }),
				description: t("support.waiting.description", {
					date: formatMoment(STORY_NOW.getTime() + DAY_MS, "en"),
				}),
				action: t("support.waiting.action"),
			}}
		/>
	),
	pictureRefused: () => (
		<ProfileView
			{...PROFILE}
			picture={{
				title: t("picture.refused.title"),
				description: t("picture.refused.description"),
				action: t("picture.change"),
			}}
		/>
	),
} satisfies Stories;
