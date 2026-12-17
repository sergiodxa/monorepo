/**
 * The notice a subject receives when another provider's account is connected to theirs, which
 * happens by itself the first time someone signs in there with the same verified address.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** Names the provider, and links to the sessions page to end one the person does not know. */
export default createEmail(emails.connectionAdded, {
	subject: ({ t, provider }) => t("emails.connectionAdded.subject", { provider }),
	body: (handle) => () => {
		let { t, locale, provider } = handle.props;
		let subject = t("emails.connectionAdded.subject", { provider });
		let body = t("emails.connectionAdded.body", { provider });
		let href = new URL(routes.account.connections.index.href(), ISSUER_HOST).toString();

		return (
			<EmailLayout lang={locale} t={t} title={subject} preview={body}>
				<Email.Heading>{subject}</Email.Heading>
				<Email.Text>{body}</Email.Text>
				<Email.Text>{t("emails.connectionAdded.expected", { provider })}</Email.Text>
				<Email.Button href={href} background={ACTION_BACKGROUND}>
					{t("emails.connectionAdded.action")}
				</Email.Button>
				<Email.Text muted>{t("emails.connectionAdded.unexpected", { provider })}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({ provider: "GitHub" }),
});
