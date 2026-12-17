/**
 * The notice that an account waits to be deleted. Its button leads to signing in, which is how
 * the account is kept, by its person or by whoever finds out somebody else asked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { formatMoment } from "~/app/http/view-models/two-step";

/** Says until when the account can be kept, and how. */
export default createEmail(emails.deletionRequested, {
	subject: ({ t }) => t("emails.deletionRequested.subject"),
	body: (handle) => () => {
		let { t, locale, until, url } = handle.props;
		let date = formatMoment(until, locale);

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.deletionRequested.heading")}
				preview={t("emails.deletionRequested.preview", { date })}
			>
				<Email.Heading>{t("emails.deletionRequested.heading")}</Email.Heading>
				<Email.Text>{t("emails.deletionRequested.body", { date })}</Email.Text>
				<Email.Text>{t("emails.deletionRequested.keep")}</Email.Text>
				<Email.Button href={url} background={ACTION_BACKGROUND}>
					{t("emails.deletionRequested.action")}
				</Email.Button>
				<Email.Text muted>{t("emails.deletionRequested.expected")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({
		until: Date.UTC(2027, 0, 4, 15, 30),
		url: "https://auth.sergiodxa.com/account/profile",
	}),
});
