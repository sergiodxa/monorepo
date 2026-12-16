/**
 * The notice a subject receives when two-step sign-in changes on their account: turned on or
 * off, reset, or passed with a recovery code. Someone who did not do it hears about it here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** Says what changed, and links to the page that shows the account's two-step sign-in. */
export default createEmail(emails.twoStepChanged, {
	subject: ({ t, change }) => t(`emails.twoStepChanged.${change}.subject`),
	body: (handle) => () => {
		let { t, locale, change } = handle.props;
		let subject = t(`emails.twoStepChanged.${change}.subject`);
		let body = t(`emails.twoStepChanged.${change}.body`);
		let href = new URL(routes.account.twoStep.index.href(), ISSUER_HOST).toString();

		return (
			<EmailLayout lang={locale} t={t} title={subject} preview={body}>
				<Email.Heading>{subject}</Email.Heading>
				<Email.Text>{body}</Email.Text>
				<Email.Text>{t("emails.twoStepChanged.expected")}</Email.Text>
				<Email.Button href={href} background={ACTION_BACKGROUND}>
					{t("emails.twoStepChanged.action")}
				</Email.Button>
				<Email.Text muted>{t("emails.twoStepChanged.unexpected")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({ change: "on" }),
});
