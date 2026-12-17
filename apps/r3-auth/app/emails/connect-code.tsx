/**
 * The one-time code that proves an address before another provider's account signs in with it.
 * It says what it is for, so nobody reads it out for something else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { EmailLayout } from "~/app/emails/layout";

/** The code and how long it lasts, with no link to follow. */
export default createEmail(emails.connectCode, {
	subject: ({ t, code }) => t("emails.connectCode.subject", { code }),
	body: (handle) => () => {
		let { t, locale, code, minutes } = handle.props;

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.connectCode.heading")}
				preview={t("emails.connectCode.preview")}
			>
				<Email.Heading>{t("emails.connectCode.heading")}</Email.Heading>
				<Email.Text>{t("emails.connectCode.body")}</Email.Text>
				<Email.Heading>{code}</Email.Heading>
				<Email.Text muted>{t("emails.connectCode.expiry", { minutes })}</Email.Text>
				<Email.Text muted>{t("emails.connectCode.ignore")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({ code: "042817", minutes: 10 }),
});
