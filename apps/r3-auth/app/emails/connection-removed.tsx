/**
 * The notice a subject receives when another provider's account stops signing in to theirs, so
 * a removal they did not make does not go unseen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** Names the provider, and links to the accounts still connected. */
export default createEmail(emails.connectionRemoved, {
	subject: ({ t, provider }) => t("emails.connectionRemoved.subject", { provider }),
	body: (handle) => () => {
		let { t, locale, provider, removedBy } = handle.props;
		let subject = t("emails.connectionRemoved.subject", { provider });
		let body = t("emails.connectionRemoved.body", { provider });
		let href = new URL(routes.account.connections.index.href(), ISSUER_HOST).toString();

		return (
			<EmailLayout lang={locale} t={t} title={subject} preview={body}>
				<Email.Heading>{subject}</Email.Heading>
				<Email.Text>{body}</Email.Text>
				<Email.Text>{t(`emails.connectionRemoved.${removedBy}.expected`)}</Email.Text>
				<Email.Button href={href} background={ACTION_BACKGROUND}>
					{t("emails.connectionRemoved.action")}
				</Email.Button>
				<Email.Text muted>{t(`emails.connectionRemoved.${removedBy}.unexpected`)}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({ provider: "GitHub", removedBy: "owner" as const }),
});
