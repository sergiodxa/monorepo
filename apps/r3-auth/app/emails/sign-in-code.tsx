/**
 * Mails the one-time code that signs a person in, or creates their account. The code sits in
 * the subject as well as the body, so a phone shows it in the notification and the person can
 * type it without opening the message.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { EmailLayout } from "~/app/emails/layout";

/**
 * The code and how long it lasts, with no link to follow: the code works only in the browser
 * that asked for it, so a forwarded or intercepted message cannot sign anyone else in.
 */
export default createEmail(emails.signInCode, {
	subject: ({ t, code }) => t("emails.signInCode.subject", { code }),
	body: (handle) => () => {
		let { t, locale, code, minutes } = handle.props;

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.signInCode.heading")}
				preview={t("emails.signInCode.preview")}
			>
				<Email.Heading>{t("emails.signInCode.heading")}</Email.Heading>
				<Email.Text>{t("emails.signInCode.body")}</Email.Text>
				<Email.Heading>{code}</Email.Heading>
				<Email.Text muted>{t("emails.signInCode.expiry", { minutes })}</Email.Text>
				<Email.Text muted>{t("emails.signInCode.ignore")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({ code: "042817", minutes: 10 }),
});
