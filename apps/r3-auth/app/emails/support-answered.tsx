/**
 * What an administrator gets once a person answered their request to open an app, since the
 * answer may come days after they asked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";
import { formatMoment } from "~/app/http/view-models/two-step";

/** Says what the person answered and, when they allowed it, until when it can be opened. */
export default createEmail(emails.supportAnswered, {
	subject: ({ t, person, app, allowed }) =>
		t(`emails.supportAnswered.${allowed ? "allowed" : "declined"}.subject`, { person, app }),
	body: (handle) => () => {
		let { t, locale, person, app, allowed, openBy, url } = handle.props;
		let answer = allowed ? ("allowed" as const) : ("declined" as const);
		let heading = t(`emails.supportAnswered.${answer}.heading`, { person });

		return (
			<EmailLayout lang={locale} t={t} title={heading} preview={heading}>
				<Email.Heading>{heading}</Email.Heading>
				<Email.Text>
					{allowed && openBy !== null
						? t("emails.supportAnswered.allowed.body", {
								person,
								app,
								date: formatMoment(openBy, locale),
							})
						: t("emails.supportAnswered.declined.body", { person, app })}
				</Email.Text>
				<Email.Button href={url} background={ACTION_BACKGROUND}>
					{t("emails.supportAnswered.action")}
				</Email.Button>
			</EmailLayout>
		);
	},
	preview: () => ({
		person: "Jane Doe",
		app: "Uptime",
		allowed: true,
		openBy: Date.UTC(2027, 0, 5, 15, 30),
		url: "https://auth.sergiodxa.com/admin",
	}),
});
