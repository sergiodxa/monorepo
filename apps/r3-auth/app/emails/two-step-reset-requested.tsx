/**
 * The warning that a two-step reset is waiting, sent when it is asked for and every day until
 * it opens. Its button stops the reset, from any inbox and without signing in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { formatMoment } from "~/app/http/view-models/two-step";

/** Says when the reset opens and how to stop it. */
export default createEmail(emails.twoStepResetRequested, {
	subject: ({ t, reminder }) =>
		t(
			reminder
				? "emails.twoStepResetRequested.reminderSubject"
				: "emails.twoStepResetRequested.subject",
		),
	body: (handle) => () => {
		let { t, locale, opensAt, url } = handle.props;
		let date = formatMoment(opensAt, locale);

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.twoStepResetRequested.heading")}
				preview={t("emails.twoStepResetRequested.preview", { date })}
			>
				<Email.Heading>{t("emails.twoStepResetRequested.heading")}</Email.Heading>
				<Email.Text>{t("emails.twoStepResetRequested.body", { date })}</Email.Text>
				<Email.Text>{t("emails.twoStepResetRequested.unexpected")}</Email.Text>
				<Email.Button href={url} background={ACTION_BACKGROUND}>
					{t("emails.twoStepResetRequested.action")}
				</Email.Button>
				<Email.Text muted>{t("emails.twoStepResetRequested.expected")}</Email.Text>
			</EmailLayout>
		);
	},
	preview: () => ({
		opensAt: Date.UTC(2027, 0, 4, 15, 30),
		url: "https://auth.sergiodxa.com/two-step/reset/cancel?reset=example&token=example",
		reminder: false,
	}),
});
