/**
 * Getting back into an account through its backup email: the address, the code sent to it, and the
 * days left to wait, with the two forms as a refusal gives them back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { formatDay, formatMoment } from "~/app/http/view-models/two-step";
import { EMAIL_CODE_LENGTH } from "~/app/services/email-code-sign-in";
import { STORY_CONTEXT, STORY_NOW, StoryPage } from "~/app/test/stories";
import RecoverView from "~/resources/views/recover";
import routes from "~/routes/web";

const { t } = STORY_CONTEXT.intl;

/** When the wait ends, three days from now. */
const OPENS_AT = STORY_NOW.getTime() + 3 * 24 * 60 * 60 * 1000;

/** The form for the backup address, as it opens. */
const ADDRESS = {
	kind: "address" as const,
	label: t("recover.address.label"),
	placeholder: t("recover.address.placeholder"),
	value: "",
	error: null,
	botCheck: null,
	submit: t("recover.send"),
};

/** The page around that form. */
const ADDRESS_PAGE = {
	title: t("recover.title"),
	description: t("recover.description"),
	back: { label: t("recover.back"), href: routes.authorize.href() },
	state: ADDRESS,
};

/** The form for the code, as it opens. */
const CODE = {
	kind: "code" as const,
	label: t("recover.code.label"),
	digits: Array.from({ length: EMAIL_CODE_LENGTH }, (_, index) =>
		t("codeField.digit", { position: index + 1, length: EMAIL_CODE_LENGTH }),
	),
	error: null,
	submit: t("recover.code.submit"),
	restart: t("recover.code.restart"),
};

/** The page around the code's form. */
const CODE_PAGE = {
	...ADDRESS_PAGE,
	title: t("recover.code.title"),
	description: t("recover.code.description", { address: "ada.backup@example.com" }),
	state: CODE,
};

export default {
	address: () => (
		<StoryPage>
			<RecoverView {...ADDRESS_PAGE} />
		</StoryPage>
	),
	fromSignIn: () => (
		<StoryPage>
			<RecoverView {...ADDRESS_PAGE} description={t("recover.fromSignIn")} />
		</StoryPage>
	),
	addressRefused: () => (
		<StoryPage>
			<RecoverView
				{...ADDRESS_PAGE}
				state={{ ...ADDRESS, value: "ada@example", error: t("changeEmail.errors.invalid") }}
			/>
		</StoryPage>
	),
	code: () => (
		<StoryPage>
			<RecoverView {...CODE_PAGE} />
		</StoryPage>
	),
	codeRefused: () => (
		<StoryPage>
			<RecoverView
				{...CODE_PAGE}
				state={{ ...CODE, error: t("authorize.errors.codeInvalid", { attempts: 4 }) }}
			/>
		</StoryPage>
	),
	waiting: () => (
		<StoryPage>
			<RecoverView
				title={t("recover.waiting.title", { day: formatDay(OPENS_AT, "en") })}
				description={t("recover.waiting.description")}
				back={{ label: t("recover.waiting.action"), href: routes.authorize.href() }}
				state={{
					kind: "waiting",
					confirmed: t("recover.waiting.confirmed"),
					wait: t("recover.waiting.wait", { date: formatMoment(OPENS_AT, "en") }),
					stop: t("recover.waiting.stop"),
					again: t("recover.waiting.again"),
					confirm: t("recover.waiting.confirm"),
				}}
			/>
		</StoryPage>
	),
} satisfies Stories;
