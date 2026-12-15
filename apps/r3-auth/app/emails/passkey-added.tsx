/**
 * The notice a subject receives when a passkey is added to their account, naming it and
 * linking to the page that removes it. A passkey signs in without the inbox, so its owner
 * hears about every new one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** Tells a subject which passkey was added, and where to remove it when it was not them. */
export default createEmail(emails.passkeyAdded, {
	subject: ({ t }) => t("emails.passkeyAdded.subject"),
	body: (handle) => () => {
		let { t, locale, name } = handle.props;
		let href = new URL(routes.account.passkeys.index.href(), ISSUER_HOST).toString();

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.passkeyAdded.heading")}
				preview={t("emails.passkeyAdded.preview")}
			>
				<Email.Heading>{t("emails.passkeyAdded.heading")}</Email.Heading>
				<Email.Text>{t("emails.passkeyAdded.body", { name })}</Email.Text>
				<Email.Text>{t("emails.passkeyAdded.expected")}</Email.Text>
				<Email.Button href={href} background={ACTION_BACKGROUND}>
					{t("emails.passkeyAdded.action")}
				</Email.Button>
				<Email.Text muted>{t("emails.passkeyAdded.unexpected")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({ name: "Safari on iOS" }),
});
