/**
 * What deleting an account takes with it: for someone with apps and past invoices, for someone with
 * neither, and with the button held back by a plan that renews.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT, STORY_PICTURE } from "~/app/test/stories";
import DeleteAccountView from "~/resources/views/account/delete";

/** Reads the texts the controller reads. */
const { t } = STORY_CONTEXT.intl;

/** The page of someone who allowed no app and bought nothing. */
const PAGE = {
	blocker: null,
	apps: {
		title: t("deleteAccount.apps.title"),
		description: t("deleteAccount.apps.description"),
		none: t("deleteAccount.apps.none"),
		items: [],
	},
	own: {
		title: t("deleteAccount.own.title"),
		items: [
			t("deleteAccount.own.details"),
			t("deleteAccount.own.access"),
			t("deleteAccount.own.tools"),
		],
		download: t("deleteAccount.own.download"),
		note: null,
	},
	submit: t("deleteAccount.submit"),
	cancel: t("deleteAccount.cancel"),
};

/** The page of a customer with two apps: one is told to delete what it has, one has to be asked. */
const CUSTOMER = {
	...PAGE,
	apps: {
		...PAGE.apps,
		items: [
			{
				id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e21",
				name: "Reader",
				logoUrl: STORY_PICTURE,
				data: t("deleteAccount.apps.told"),
			},
			{
				id: "0198c1f2-7b1e-7c3a-9a44-1f0d2c9b7e22",
				name: "Uptime",
				logoUrl: null,
				data: t("deleteAccount.apps.untold"),
			},
		],
	},
	own: { ...PAGE.own, note: t("deleteAccount.own.invoices") },
};

export default {
	appsAndInvoices: () => <DeleteAccountView {...CUSTOMER} />,
	noApps: () => <DeleteAccountView {...PAGE} />,
	planRenews: () => (
		<DeleteAccountView
			{...CUSTOMER}
			blocker={{
				title: t("deleteAccount.plan.title"),
				description: t("deleteAccount.plan.description"),
				action: { label: t("deleteAccount.plan.action"), href: "/account/billing" },
			}}
		/>
	),
} satisfies Stories;
