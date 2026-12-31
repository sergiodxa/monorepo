/**
 * Confirming an address with a mailed code: before one is sent, asking for it, after a wrong one, and
 * with the button for another code gone while the one sent is the only one to use.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { maxIs } from "@sdxc/u/size";

import { STORY_CONTEXT } from "~/app/test/stories";
import { MailedCodeForm } from "~/resources/components/mailed-code-form";
import routes from "~/routes/web";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The name of each box, as the page's controller words them. */
const DIGITS = Array.from({ length: 6 }, (_, index) =>
	t("codeField.digit", { position: index + 1, length: 6 }),
);

/** The form in the column a sign-in step has. */
function MailedCode(handle: Handle<{ sent: boolean; error?: string; resend?: boolean }>) {
	return () => {
		let { sent, error = null, resend = true } = handle.props;
		return (
			<div mix={maxIs("24rem")}>
				<MailedCodeForm
					action={routes.passwordConfirm.action.href()}
					sent={sent}
					error={error}
					labels={{
						send: t("passwordConfirm.send"),
						resend: resend ? t("authorize.forms.emailCode.resend") : null,
						code: t("passwordConfirm.code"),
						digits: DIGITS,
						submit: t("passwordConfirm.submit"),
					}}
				/>
			</div>
		);
	};
}

export default {
	notSent: () => <MailedCode sent={false} />,
	sent: () => <MailedCode sent />,
	refused: () => <MailedCode sent error={t("authorize.errors.codeInvalid", { attempts: 3 })} />,
	onlyCode: () => <MailedCode sent resend={false} />,
} satisfies Stories;
