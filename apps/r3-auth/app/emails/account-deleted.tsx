/**
 * The last message an account gets: it is gone. It is sent after the account was erased, to the
 * address it had.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { EmailLayout } from "~/app/emails/layout";

/** Says the account is gone and that the address is free again. */
export default createEmail(emails.accountDeleted, {
	subject: ({ t }) => t("emails.accountDeleted.subject"),
	body: (handle) => () => {
		let { t, locale } = handle.props;

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.accountDeleted.heading")}
				preview={t("emails.accountDeleted.preview")}
			>
				<Email.Heading>{t("emails.accountDeleted.heading")}</Email.Heading>
				<Email.Text>{t("emails.accountDeleted.body")}</Email.Text>
				<Email.Text muted>{t("emails.accountDeleted.again")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({}),
});
