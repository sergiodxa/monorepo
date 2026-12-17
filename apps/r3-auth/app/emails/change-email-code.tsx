/**
 * The one-time code that proves the address an account is about to move to. It says what it is
 * for, so nobody who receives it by mistake passes it on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { EmailLayout } from "~/app/emails/layout";

/** The code and how long it lasts, with no link to follow. */
export default createEmail(emails.changeEmailCode, {
	subject: ({ t, code }) => t("emails.changeEmailCode.subject", { code }),
	body: (handle) => () => {
		let { t, locale, code, minutes } = handle.props;

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.changeEmailCode.heading")}
				preview={t("emails.changeEmailCode.preview")}
			>
				<Email.Heading>{t("emails.changeEmailCode.heading")}</Email.Heading>
				<Email.Text>{t("emails.changeEmailCode.body")}</Email.Text>
				<Email.Heading>{code}</Email.Heading>
				<Email.Text muted>{t("emails.changeEmailCode.expiry", { minutes })}</Email.Text>
				<Email.Text muted>{t("emails.changeEmailCode.ignore")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({ code: "042817", minutes: 10 }),
});
