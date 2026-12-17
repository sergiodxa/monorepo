/**
 * The one-time code that proves a backup address to whoever is getting back into an account. It
 * says what it is for, so nobody who receives it by mistake passes it on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { EmailLayout } from "~/app/emails/layout";

/** The code and how long it lasts, with no link to follow. */
export default createEmail(emails.recoveryCode, {
	subject: ({ t, code }) => t("emails.recoveryCode.subject", { code }),
	body: (handle) => () => {
		let { t, locale, code, minutes } = handle.props;

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.recoveryCode.heading")}
				preview={t("emails.recoveryCode.preview")}
			>
				<Email.Heading>{t("emails.recoveryCode.heading")}</Email.Heading>
				<Email.Text>{t("emails.recoveryCode.body")}</Email.Text>
				<Email.Heading>{code}</Email.Heading>
				<Email.Text muted>{t("emails.recoveryCode.expiry", { minutes })}</Email.Text>
				<Email.Text muted>{t("emails.recoveryCode.ignore")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({ code: "042817", minutes: 10 }),
});
