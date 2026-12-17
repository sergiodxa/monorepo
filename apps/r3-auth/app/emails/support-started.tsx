/**
 * The notice a person gets each time an administrator opens an app as them, with the page
 * where they can end it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { formatMoment } from "~/app/http/view-models/two-step";

/** Says who is there, in which app, until when, and how to end it now. */
export default createEmail(emails.supportStarted, {
	subject: ({ t, admin, app }) => t("emails.supportStarted.subject", { admin, app }),
	body: (handle) => () => {
		let { t, locale, admin, app, permissions, endsAt, url } = handle.props;
		let date = formatMoment(endsAt, locale);

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.supportStarted.heading", { admin, app })}
				preview={t("emails.supportStarted.preview", { date })}
			>
				<Email.Heading>{t("emails.supportStarted.heading", { admin, app })}</Email.Heading>
				<Email.Text>{t("emails.supportStarted.body", { date })}</Email.Text>
				<Email.Text>{t("emails.supportStarted.permissions")}</Email.Text>
				{permissions.map((permission) => (
					<Email.Text key={permission}>{`• ${permission}`}</Email.Text>
				))}
				<Email.Button href={url} background={ACTION_BACKGROUND}>
					{t("emails.supportStarted.action")}
				</Email.Button>
			</EmailLayout>
		);
	},
	preview: () => ({
		admin: "Ada Lovelace",
		app: "Uptime",
		permissions: ["See your monitors and their history"],
		endsAt: Date.UTC(2027, 0, 4, 16, 30),
		url: "https://auth.sergiodxa.com/account/support",
	}),
});
