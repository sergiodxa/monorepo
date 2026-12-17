/**
 * The one-time code that proves the address an account is about to keep as its backup. It says
 * what it is for, so nobody who receives it by mistake passes it on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { EmailLayout } from "~/app/emails/layout";

/** The code and how long it lasts, with no link to follow. */
export default createEmail(emails.backupEmailCode, {
	subject: ({ t, code }) => t("emails.backupEmailCode.subject", { code }),
	body: (handle) => () => {
		let { t, locale, code, minutes } = handle.props;

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.backupEmailCode.heading")}
				preview={t("emails.backupEmailCode.preview")}
			>
				<Email.Heading>{t("emails.backupEmailCode.heading")}</Email.Heading>
				<Email.Text>{t("emails.backupEmailCode.body")}</Email.Text>
				<Email.Heading>{code}</Email.Heading>
				<Email.Text muted>{t("emails.backupEmailCode.expiry", { minutes })}</Email.Text>
				<Email.Text muted>{t("emails.backupEmailCode.ignore")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({ code: "042817", minutes: 10 }),
});
