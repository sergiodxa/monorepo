/**
 * The warning that someone is getting into an account with its backup address, sent when it is
 * asked for and every day until it opens. Its button stops it, without signing in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { formatMoment } from "~/app/http/view-models/two-step";

/** Says when they can finish and how to stop it. */
export default createEmail(emails.recoveryRequested, {
	subject: ({ t, reminder }) =>
		t(reminder ? "emails.recoveryRequested.reminderSubject" : "emails.recoveryRequested.subject"),
	body: (handle) => () => {
		let { t, locale, opensAt, url } = handle.props;
		let date = formatMoment(opensAt, locale);

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.recoveryRequested.heading")}
				preview={t("emails.recoveryRequested.preview", { date })}
			>
				<Email.Heading>{t("emails.recoveryRequested.heading")}</Email.Heading>
				<Email.Text>{t("emails.recoveryRequested.body", { date })}</Email.Text>
				<Email.Text>{t("emails.recoveryRequested.unexpected")}</Email.Text>
				<Email.Button href={url} background={ACTION_BACKGROUND}>
					{t("emails.recoveryRequested.action")}
				</Email.Button>
				<Email.Text muted>{t("emails.recoveryRequested.expected")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({
		opensAt: Date.UTC(2027, 0, 4, 15, 30),
		url: "https://auth.sergiodxa.com/recover/stop?backup=example&token=example",
		reminder: false,
	}),
});
