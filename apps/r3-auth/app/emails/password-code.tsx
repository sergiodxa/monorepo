/**
 * The one-time code that proves the inbox before a password is added to an account another
 * provider signed in to. It says what it is for, so nobody reads it out for something else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { EmailLayout } from "~/app/emails/layout";

/** The code and how long it lasts, with no link to follow. */
export default createEmail(emails.passwordCode, {
	subject: ({ t, code }) => t("emails.passwordCode.subject", { code }),
	body: (handle) => () => {
		let { t, locale, code, minutes } = handle.props;

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.passwordCode.heading")}
				preview={t("emails.passwordCode.preview")}
			>
				<Email.Heading>{t("emails.passwordCode.heading")}</Email.Heading>
				<Email.Text>{t("emails.passwordCode.body")}</Email.Text>
				<Email.Heading>{code}</Email.Heading>
				<Email.Text muted>{t("emails.passwordCode.expiry", { minutes })}</Email.Text>
				<Email.Text muted>{t("emails.passwordCode.ignore")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({ code: "042817", minutes: 10 }),
});
