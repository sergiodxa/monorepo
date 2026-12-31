/**
 * The button that signs in with a passkey, plain and marked as the way this browser signed in last.
 * Pressing it opens the browser's own prompt with sample options.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { maxIs } from "@sdxc/u/size";

import { STORY_CONTEXT } from "~/app/test/stories";
import PasskeySignIn from "~/resources/components/passkey-sign-in";
import routes from "~/routes/web";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** The props both stories share, with options for the stories server's own address. */
const BUTTON = {
	action: routes.passkeySignIn.href(),
	options: JSON.stringify({
		rpId: "localhost",
		challenge: "c2FtcGxlLWNoYWxsZW5nZQ",
		allowCredentials: [],
		userVerification: "preferred",
	}),
	label: t("authorize.forms.passkey.cta"),
	failed: t("authorize.forms.passkey.failed"),
	badge: null,
};

export default {
	plain: () => (
		<div mix={maxIs("24rem")}>
			<PasskeySignIn {...BUTTON} />
		</div>
	),
	lastUsed: () => (
		<div mix={maxIs("24rem")}>
			<PasskeySignIn {...BUTTON} badge={t("authorize.forms.lastUsed")} />
		</div>
	),
} satisfies Stories;
