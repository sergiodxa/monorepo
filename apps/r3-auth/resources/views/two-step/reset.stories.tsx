/**
 * Resetting two-step sign-in without the app or a recovery code: before it starts, with the code on
 * its way, with a wrong one, and while the reset waits for its day.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { formatDay, formatMoment } from "~/app/http/view-models/two-step";
import { EMAIL_CODE_LENGTH } from "~/app/services/email-code-sign-in";
import { STORY_CONTEXT, STORY_NOW, StoryPage } from "~/app/test/stories";
import TwoStepResetView from "~/resources/views/two-step/reset";

const { t } = STORY_CONTEXT.intl;

/** When the wait ends, three days from now. */
const OPENS_AT = STORY_NOW.getTime() + 3 * 24 * 60 * 60 * 1000;

/** The page before anything was asked for. */
const PAGE = {
	app: { name: "Reader", logoUrl: null },
	title: t("twoStep.reset.title"),
	description: t("twoStep.reset.later"),
	step: "start" as const,
	error: null,
	waiting: {
		confirmed: t("twoStep.reset.waiting.confirmed"),
		wait: t("twoStep.reset.waiting.wait", { date: formatMoment(OPENS_AT, "en") }),
		stop: t("twoStep.reset.waiting.stop"),
		again: t("twoStep.reset.waiting.again"),
		choose: t("twoStep.reset.waiting.choose", {
			recovery: t("twoStep.verify.useRecovery"),
			lost: t("twoStep.recovery.lost"),
		}),
	},
	labels: {
		send: t("twoStep.reset.send"),
		resend: t("authorize.forms.emailCode.resend"),
		code: t("twoStep.verify.label"),
		digits: Array.from({ length: EMAIL_CODE_LENGTH }, (_, index) =>
			t("codeField.digit", { position: index + 1, length: EMAIL_CODE_LENGTH }),
		),
		submit: t("twoStep.reset.submit"),
		back: t("twoStep.reset.back"),
	},
};

/** The page while a code is on its way. */
const SENT_PAGE = {
	...PAGE,
	description: t("twoStep.reset.sent", { address: "ada@example.com" }),
	step: "code" as const,
};

export default {
	start: () => (
		<StoryPage>
			<TwoStepResetView {...PAGE} />
		</StoryPage>
	),
	codeSent: () => (
		<StoryPage>
			<TwoStepResetView {...SENT_PAGE} />
		</StoryPage>
	),
	codeRefused: () => (
		<StoryPage>
			<TwoStepResetView {...SENT_PAGE} error={t("authorize.errors.codeInvalid", { attempts: 4 })} />
		</StoryPage>
	),
	waiting: () => (
		<StoryPage>
			<TwoStepResetView
				{...PAGE}
				title={t("twoStep.reset.waiting.title", { day: formatDay(OPENS_AT, "en") })}
				description={t("twoStep.reset.waiting.description")}
				step="waiting"
			/>
		</StoryPage>
	),
} satisfies Stories;
