/**
 * The email registry: every email `app/emails/index.ts` declares, mapped onto its template
 * through `lazy()`, so a send imports only the template it renders. It holds no transport, so
 * the Worker's mailers and the command line share it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createMail, lazy } from "@sdxc/mail";

import emails from "~/app/emails";
import { translate } from "~/app/initializers/i18n";

/** The registry the router, the job dispatcher and the command line hand their mailers. */
export const mail = createMail({ translator: translate });

mail.map(
	emails.newSignIn,
	lazy(() => import("~/app/emails/new-sign-in")),
);
mail.map(
	emails.passwordChanged,
	lazy(() => import("~/app/emails/password-changed")),
);
mail.map(
	emails.resetPassword,
	lazy(() => import("~/app/emails/reset-password")),
);
mail.map(
	emails.verifyEmail,
	lazy(() => import("~/app/emails/verify-email")),
);
mail.map(
	emails.signInCode,
	lazy(() => import("~/app/emails/sign-in-code")),
);
mail.map(
	emails.passkeyAdded,
	lazy(() => import("~/app/emails/passkey-added")),
);
mail.map(
	emails.passkeyRemoved,
	lazy(() => import("~/app/emails/passkey-removed")),
);
mail.map(
	emails.passwordAdded,
	lazy(() => import("~/app/emails/password-added")),
);
mail.map(
	emails.passwordCode,
	lazy(() => import("~/app/emails/password-code")),
);
mail.map(
	emails.connectionAdded,
	lazy(() => import("~/app/emails/connection-added")),
);
mail.map(
	emails.connectCode,
	lazy(() => import("~/app/emails/connect-code")),
);
mail.map(
	emails.changeEmailCode,
	lazy(() => import("~/app/emails/change-email-code")),
);
mail.map(
	emails.emailChanged,
	lazy(() => import("~/app/emails/email-changed")),
);
mail.map(
	emails.backupEmailCode,
	lazy(() => import("~/app/emails/backup-email-code")),
);
mail.map(
	emails.backupEmailChanged,
	lazy(() => import("~/app/emails/backup-email-changed")),
);
mail.map(
	emails.recoveryCode,
	lazy(() => import("~/app/emails/recovery-code")),
);
mail.map(
	emails.recoveryRequested,
	lazy(() => import("~/app/emails/recovery-requested")),
);
mail.map(
	emails.deletionRequested,
	lazy(() => import("~/app/emails/deletion-requested")),
);
mail.map(
	emails.accountDeleted,
	lazy(() => import("~/app/emails/account-deleted")),
);
mail.map(
	emails.connectionRemoved,
	lazy(() => import("~/app/emails/connection-removed")),
);
mail.map(
	emails.twoStepChanged,
	lazy(() => import("~/app/emails/two-step-changed")),
);
mail.map(
	emails.twoStepResetCode,
	lazy(() => import("~/app/emails/two-step-reset-code")),
);
mail.map(
	emails.twoStepResetRequested,
	lazy(() => import("~/app/emails/two-step-reset-requested")),
);
mail.map(
	emails.supportRequested,
	lazy(() => import("~/app/emails/support-requested")),
);
mail.map(
	emails.supportAnswered,
	lazy(() => import("~/app/emails/support-answered")),
);
mail.map(
	emails.supportStarted,
	lazy(() => import("~/app/emails/support-started")),
);
mail.map(
	emails.agentConnected,
	lazy(() => import("~/app/emails/agent-connected")),
);

declare module "@sdxc/mail" {
	/** Types the `t()` every template receives with the keys of the app's message bundles. */
	interface MailTypes {
		translate: ReturnType<typeof translate>["t"];
	}
}
