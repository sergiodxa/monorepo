/**
 * The offer of a passkey at the end of a sign-in: to someone who may create a password instead, to
 * someone who may not, and after an attempt that failed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT, StoryPage } from "~/app/test/stories";
import PasskeyOfferView from "~/resources/views/passkey-offer";
import routes from "~/routes/web";

const { t } = STORY_CONTEXT.intl;

/** Enrolment options as the server words them, for the machine the stories run on. */
const ENROL_OPTIONS = JSON.stringify({
	challenge: "c2FtcGxlLWNoYWxsZW5nZQ",
	rp: { id: "localhost", name: "Auth" },
	user: { id: "c2FtcGxlLXVzZXI", name: "ada@example.com", displayName: "Ada Lovelace" },
	pubKeyCredParams: [{ type: "public-key", alg: -7 }],
});

/** The offer to someone whose account has no password. */
const PAGE = {
	app: { name: "Reader", logoUrl: null },
	action: routes.passkeyOffer.action.href(),
	title: t("passkeyOffer.title"),
	description: t("passkeyOffer.description"),
	error: null,
	returnsTo: t("passkeyOffer.returnsTo", { host: "reader.example.com" }),
	passwordHref: routes.passwordOffer.index.href(),
	enrolOptions: ENROL_OPTIONS,
	labels: {
		enrol: t("passkeyOffer.enrol"),
		unsupported: t("passkeys.enrol.unsupported"),
		failed: t("passkeys.enrol.failed"),
		password: t("passkeyOffer.password"),
		skip: t("passkeyOffer.skip"),
	},
};

export default {
	withPassword: () => (
		<StoryPage>
			<PasskeyOfferView {...PAGE} />
		</StoryPage>
	),
	passkeyOnly: () => (
		<StoryPage>
			<PasskeyOfferView {...PAGE} passwordHref={null} />
		</StoryPage>
	),
	refused: () => (
		<StoryPage>
			<PasskeyOfferView {...PAGE} error={t("passkeys.errors.challenge")} />
		</StoryPage>
	),
} satisfies Stories;
