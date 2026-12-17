/**
 * The question a person gets when an administrator asks to open one of their apps as them. Its
 * button opens the page where they answer, so reading the email alone allows nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { formatMoment } from "~/app/http/view-models/two-step";

/** Says who asks, for which app, why, and what they could do there. */
export default createEmail(emails.supportRequested, {
	subject: ({ t, app }) => t("emails.supportRequested.subject", { app }),
	body: (handle) => () => {
		let { t, locale, admin, app, reason, permissions, answerBy, url } = handle.props;
		let date = formatMoment(answerBy, locale);

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.supportRequested.heading", { app })}
				preview={t("emails.supportRequested.preview", { admin })}
			>
				<Email.Heading>{t("emails.supportRequested.heading", { app })}</Email.Heading>
				<Email.Text>{t("emails.supportRequested.body", { admin, app })}</Email.Text>
				<Email.Text>{t("emails.supportRequested.reason", { reason })}</Email.Text>
				<Email.Text>{t("emails.supportRequested.permissions")}</Email.Text>
				{permissions.map((permission) => (
					<Email.Text key={permission}>{`• ${permission}`}</Email.Text>
				))}
				<Email.Text>{t("emails.supportRequested.limit")}</Email.Text>
				<Email.Button href={url} background={ACTION_BACKGROUND}>
					{t("emails.supportRequested.action")}
				</Email.Button>
				<Email.Text muted>{t("emails.supportRequested.ignore", { date })}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({
		admin: "Ada Lovelace",
		app: "Uptime",
		reason: "You wrote that the monitor for your shop shows as down.",
		permissions: ["See your monitors and their history"],
		answerBy: Date.UTC(2027, 0, 4, 15, 30),
		url: "https://auth.sergiodxa.com/account/support",
	}),
});
