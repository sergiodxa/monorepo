/**
 * The notice to an account's address that its backup address was added or removed. A backup is a
 * way into the account, so its owner hears of every change to it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { ISSUER_HOST } from "~/config/oidc";
import routes from "~/routes/web";

/** Names the backup address, or says there is none, and links to where it is changed. */
export default createEmail(emails.backupEmailChanged, {
	subject: ({ t, address }) =>
		t(address ? "emails.backupEmailChanged.added" : "emails.backupEmailChanged.removed"),
	body: (handle) => () => {
		let { t, locale, address } = handle.props;
		let title = t(
			address ? "emails.backupEmailChanged.added" : "emails.backupEmailChanged.removed",
		);
		let body = address
			? t("emails.backupEmailChanged.addedBody", { address })
			: t("emails.backupEmailChanged.removedBody");
		let href = new URL(routes.account.backupEmail.index.href(), ISSUER_HOST).toString();

		return (
			<EmailLayout lang={locale} t={t} title={title} preview={body}>
				<Email.Heading>{title}</Email.Heading>
				<Email.Text>{body}</Email.Text>
				<Email.Text>{t("emails.backupEmailChanged.unexpected")}</Email.Text>
				<Email.Button href={href} background={ACTION_BACKGROUND}>
					{t("emails.backupEmailChanged.action")}
				</Email.Button>
				<Email.Text muted>{t("emails.backupEmailChanged.expected")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({ address: "jane.backup@example.com" }),
});
