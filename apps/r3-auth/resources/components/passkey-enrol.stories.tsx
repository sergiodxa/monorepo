/**
 * The button that adds a passkey, at its own width and filling a sign-in step's column. Pressing it
 * opens the browser's own prompt with sample options.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { maxIs } from "@sdxc/u/size";

import { STORY_CONTEXT } from "~/app/test/stories";
import PasskeyEnrol from "~/resources/components/passkey-enrol";
import routes from "~/routes/web";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** Enrolment options of the shape the server issues, for the stories server's own address. */
const OPTIONS = JSON.stringify({
	rp: { id: "localhost", name: "Auth" },
	user: { id: "c2FtcGxlLXVzZXI", name: "ada@example.com", displayName: "Ada Lovelace" },
	challenge: "c2FtcGxlLWNoYWxsZW5nZQ",
	pubKeyCredParams: [{ type: "public-key", alg: -7 }],
	excludeCredentials: [],
	authenticatorSelection: { residentKey: "required", userVerification: "preferred" },
});

/** The props both stories share. */
const BUTTON = {
	action: routes.account.passkeys.action.href(),
	options: OPTIONS,
	label: t("passkeys.enrol.label"),
	unsupported: t("passkeys.enrol.unsupported"),
	failed: t("passkeys.enrol.failed"),
};

export default {
	centered: () => <PasskeyEnrol {...BUTTON} />,
	fill: () => (
		<div mix={maxIs("24rem")}>
			<PasskeyEnrol {...BUTTON} fill />
		</div>
	),
} satisfies Stories;
