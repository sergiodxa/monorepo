/**
 * Creating a password at the end of a sign-in: the form as it opens, after a refused password, and
 * after enough of them that it says none is needed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { PASSWORD_MIN_LENGTH } from "~/app/services/password-policy";
import { STORY_CONTEXT, StoryPage } from "~/app/test/stories";
import PasswordOfferView from "~/resources/views/password-offer";

const { t } = STORY_CONTEXT.intl;

/** The field before anything was refused. */
const FIELD = {
	label: t("passwordOffer.password"),
	minLength: PASSWORD_MIN_LENGTH,
	rule: t("passwordOffer.rule", { minLength: PASSWORD_MIN_LENGTH }),
	strengthLabel: t("passwordOffer.strength.label"),
	strengths: {
		weak: t("passwordOffer.strength.weak"),
		fair: t("passwordOffer.strength.fair"),
		strong: t("passwordOffer.strength.strong"),
	},
	identifiers: ["ada@example.com", "ada"],
	showLabel: t("passwordField.show"),
	suggest: {
		offer: t("passwordOffer.suggest.offer"),
		another: t("passwordOffer.suggest.another"),
		copy: t("passwordOffer.suggest.copy"),
		copied: t("passwordOffer.suggest.copied"),
		keep: t("passwordOffer.suggest.keep"),
	},
	error: null,
};

/** The form as it opens. */
const PAGE = {
	app: { name: "Reader", logoUrl: null },
	email: "ada@example.com",
	title: t("passwordOffer.title"),
	field: FIELD,
	offerCodes: false,
	labels: {
		submit: t("passwordOffer.submit"),
		skip: t("passkeyOffer.skip"),
		codes: {
			description: t("passwordOffer.codes.description"),
			submit: t("passwordOffer.codes.submit"),
		},
	},
};

export default {
	empty: () => (
		<StoryPage>
			<PasswordOfferView {...PAGE} />
		</StoryPage>
	),
	refused: () => (
		<StoryPage>
			<PasswordOfferView {...PAGE} field={{ ...FIELD, error: t("password.policy.breached") }} />
		</StoryPage>
	),
	codesOffered: () => (
		<StoryPage>
			<PasswordOfferView
				{...PAGE}
				field={{ ...FIELD, error: t("password.policy.common") }}
				offerCodes
			/>
		</StoryPage>
	),
} satisfies Stories;
