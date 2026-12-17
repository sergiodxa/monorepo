/**
 * The notice a person gets when an AI tool starts using one of their apps, with the page where they
 * can disconnect it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createEmail, Email } from "@sdxc/mail";

import emails from "~/app/emails";
import { ACTION_BACKGROUND, EmailLayout } from "~/app/emails/layout";

/** Names the tool, where it is from, the app, and what it may do there. */
export default createEmail(emails.agentConnected, {
	subject: ({ t, agent, app }) => t("emails.agentConnected.subject", { agent, app }),
	body: (handle) => () => {
		let { t, locale, agent, host, app, permissions, url } = handle.props;

		return (
			<EmailLayout
				lang={locale}
				t={t}
				title={t("emails.agentConnected.heading", { agent, app })}
				preview={t("emails.agentConnected.body", { agent, host, app })}
			>
				<Email.Heading>{t("emails.agentConnected.heading", { agent, app })}</Email.Heading>
				<Email.Text>{t("emails.agentConnected.body", { agent, host, app })}</Email.Text>
				<Email.Text>{t("emails.agentConnected.permissions")}</Email.Text>
				{permissions.map((permission) => (
					<Email.Text key={permission}>{`• ${permission}`}</Email.Text>
				))}
				<Email.Text>{t("emails.agentConnected.warning")}</Email.Text>
				<Email.Button href={url} background={ACTION_BACKGROUND}>
					{t("emails.agentConnected.action")}
				</Email.Button>
			</EmailLayout>
		);
	},
	preview: () => ({
		agent: "Claude",
		host: "claude.ai",
		app: "Uptime",
		permissions: ["See everything you can see in Uptime"],
		url: "https://auth.sergiodxa.com/account/grants",
	}),
});
