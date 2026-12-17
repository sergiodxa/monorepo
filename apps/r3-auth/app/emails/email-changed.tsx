/**
 * The warning sent to the address an account moved away from. Its button brings the address
 * back, from any inbox and without signing in, which is what its owner has left if somebody
 * else made the change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { formatMoment } from "~/app/http/view-models/two-step";

/** Says the address changed, and until when the button undoes it. */
export default createEmail(emails.emailChanged, {
	subject: ({ t }) => t("emails.emailChanged.subject"),
	body: (handle) => () => {
		let { t, locale, undoUntil, url } = handle.props;
		let date = formatMoment(undoUntil, locale);

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.emailChanged.heading")}
				preview={t("emails.emailChanged.preview", { date })}
			>
				<Email.Heading>{t("emails.emailChanged.heading")}</Email.Heading>
				<Email.Text>{t("emails.emailChanged.body")}</Email.Text>
				<Email.Text>{t("emails.emailChanged.unexpected", { date })}</Email.Text>
				<Email.Button href={url} background={ACTION_BACKGROUND}>
					{t("emails.emailChanged.action")}
				</Email.Button>
				<Email.Text muted>{t("emails.emailChanged.expected")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({
		undoUntil: Date.UTC(2027, 0, 4, 15, 30),
		url: "https://auth.sergiodxa.com/email/undo?change=example&token=example",
	}),
});
