/**
 * The one-time code that proves the inbox before a two-step reset. It says what it is for, so
 * someone talked into reading it out can tell that they should not.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { EmailLayout } from "~/app/emails/layout";

/** The code and how long it lasts, with no link to follow. */
export default createEmail(emails.twoStepResetCode, {
	subject: ({ t, code }) => t("emails.twoStepResetCode.subject", { code }),
	body: (handle) => () => {
		let { t, locale, code, minutes } = handle.props;

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.twoStepResetCode.heading")}
				preview={t("emails.twoStepResetCode.preview")}
			>
				<Email.Heading>{t("emails.twoStepResetCode.heading")}</Email.Heading>
				<Email.Text>{t("emails.twoStepResetCode.body")}</Email.Text>
				<Email.Heading>{code}</Email.Heading>
				<Email.Text muted>{t("emails.twoStepResetCode.expiry", { minutes })}</Email.Text>
				<Email.Text muted>{t("emails.twoStepResetCode.ignore")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({ code: "042817", minutes: 10 }),
});
