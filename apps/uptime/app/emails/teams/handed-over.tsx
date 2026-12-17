/**
 * Tells somebody that a team they were in is now theirs, because its owner deleted their
 * account: what that means, and who pays for its checks from here on. It names only the team,
 * since the departed owner's identity and address are being erased.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";

export default createEmail(emails.teams.handedOver, {
	subject: ({ team, t }) => t("emails.teamHandedOver.subject", { team }),
	body: (handle) => () => {
		let { t, locale, team, subscribed, url } = handle.props;

		return (
			<Email.Layout
				lang={locale}
				title={t("emails.teamHandedOver.heading", { team })}
				preview={t("emails.teamHandedOver.preview")}
			>
				<Email.Heading>{t("emails.teamHandedOver.heading", { team })}</Email.Heading>
				<Email.Text>{t("emails.teamHandedOver.body", { team })}</Email.Text>
				<Email.Text>
					{subscribed ? t("emails.teamHandedOver.running") : t("emails.teamHandedOver.paused")}
				</Email.Text>
				<Email.Button href={url}>
					{subscribed ? t("emails.teamHandedOver.open") : t("emails.teamHandedOver.subscribe")}
				</Email.Button>
				<Email.Footer>{t("emails.teamHandedOver.footer", { team })}</Email.Footer>
			</Email.Layout>
		);
	},
	preview: () => ({
		team: "Acme",
		subscribed: false,
		url: "https://uptime.sergiodxa.com/app/acme/checkout",
	}),
});
