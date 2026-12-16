/**
 * The notice a subject receives when a password is first added to their account, since a
 * password someone else chose would keep letting them in. It links to choosing another one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** Says the account has a password now, and links to replacing it. */
export default createEmail(emails.passwordAdded, {
	subject: ({ t }) => t("emails.passwordAdded.subject"),
	body: (handle) => () => {
		let { t, locale } = handle.props;
		let subject = t("emails.passwordAdded.subject");
		let body = t("emails.passwordAdded.body");
		let href = new URL(routes.password.forgot.index.href(), ISSUER_HOST).toString();

		return (
			<EmailLayout lang={locale} t={t} title={subject} preview={body}>
				<Email.Heading>{subject}</Email.Heading>
				<Email.Text>{body}</Email.Text>
				<Email.Text>{t("emails.passwordAdded.expected")}</Email.Text>
				<Email.Button href={href} background={ACTION_BACKGROUND}>
					{t("emails.passwordAdded.action")}
				</Email.Button>
				<Email.Text muted>{t("emails.passwordAdded.unexpected")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({}),
});
