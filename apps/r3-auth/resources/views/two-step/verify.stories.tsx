/**
 * The second step of a sign-in, with a code from the app or a recovery code, each as it opens and
 * after a refusal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { EMAIL_CODE_LENGTH } from "~/app/services/email-code-sign-in";
import { STORY_CONTEXT, StoryPage } from "~/app/test/stories";
import TwoStepView from "~/resources/views/two-step/verify";

const { t } = STORY_CONTEXT.intl;

/** The page asking for the app's code. */
const PAGE = {
	app: { name: "Reader", logoUrl: null },
	title: t("twoStep.verify.title"),
	description: t("twoStep.verify.description"),
	recovery: false,
	error: null,
	labels: {
		code: t("twoStep.verify.label"),
		digits: Array.from({ length: EMAIL_CODE_LENGTH }, (_, index) =>
			t("codeField.digit", { position: index + 1, length: EMAIL_CODE_LENGTH }),
		),
		submit: t("twoStep.verify.submit"),
		useRecovery: t("twoStep.verify.useRecovery"),
		useApp: t("twoStep.recovery.useApp"),
		lost: t("twoStep.recovery.lost"),
		otherAccount: t("twoStep.otherAccount"),
	},
};

/** The page asking for a recovery code instead. */
const RECOVERY_PAGE = {
	...PAGE,
	title: t("twoStep.recovery.title"),
	description: t("twoStep.recovery.description"),
	recovery: true,
	labels: { ...PAGE.labels, code: t("twoStep.recovery.label") },
};

export default {
	appCode: () => (
		<StoryPage>
			<TwoStepView {...PAGE} />
		</StoryPage>
	),
	appCodeLocked: () => (
		<StoryPage>
			<TwoStepView {...PAGE} error={t("twoStep.errors.locked", { minutes: 15 })} />
		</StoryPage>
	),
	recoveryCode: () => (
		<StoryPage>
			<TwoStepView {...RECOVERY_PAGE} />
		</StoryPage>
	),
	recoveryCodeRefused: () => (
		<StoryPage>
			<TwoStepView {...RECOVERY_PAGE} error={t("twoStep.errors.invalidRecovery")} />
		</StoryPage>
	),
} satisfies Stories;
