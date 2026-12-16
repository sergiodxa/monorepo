/**
 * The notice a subject receives when one of their passkeys is removed, since someone taking an
 * account over would remove the ways back in. It links to the passkeys that are left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** Names the passkey that is gone, and links to the ones that are left. */
export default createEmail(emails.passkeyRemoved, {
	subject: ({ t }) => t("emails.passkeyRemoved.subject"),
	body: (handle) => () => {
		let { t, locale, name } = handle.props;
		let subject = t("emails.passkeyRemoved.subject");
		let body = t("emails.passkeyRemoved.body", { name });
		let href = new URL(routes.account.passkeys.index.href(), ISSUER_HOST).toString();

		return (
			<EmailLayout lang={locale} t={t} title={subject} preview={body}>
				<Email.Heading>{subject}</Email.Heading>
				<Email.Text>{body}</Email.Text>
				<Email.Text>{t("emails.passkeyRemoved.expected")}</Email.Text>
				<Email.Button href={href} background={ACTION_BACKGROUND}>
					{t("emails.passkeyRemoved.action")}
				</Email.Button>
				<Email.Text muted>{t("emails.passkeyRemoved.unexpected")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({ name: "Safari on iOS" }),
});
