/**
 * How a step ends when there is nothing left to fill in: with one way on, with a quieter one beside
 * it, with quiet ones alone, and with none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { formatMoment } from "~/app/http/view-models/two-step";
import { STORY_CONTEXT, STORY_NOW, StoryPage } from "~/app/test/stories";
import NoticeView from "~/resources/views/notice";
import routes from "~/routes/web";

const { t } = STORY_CONTEXT.intl;

/** When the account goes, seven days from now. */
const DELETES_AT = STORY_NOW.getTime() + 7 * 24 * 60 * 60 * 1000;

export default {
	oneWayOn: () => (
		<StoryPage>
			<NoticeView
				title={t("password.done.title")}
				description={t("password.done.description")}
				action={{ label: t("password.done.action"), href: routes.authorize.href() }}
			/>
		</StoryPage>
	),
	signInExpired: () => (
		<StoryPage>
			<NoticeView
				title={t("authorize.problem.expired.title")}
				description={t("authorize.problem.expired.description")}
				action={{
					label: t("authorize.problem.expired.action"),
					href: routes.authorize.href(),
				}}
			/>
		</StoryPage>
	),
	signInFailed: () => (
		<StoryPage>
			<NoticeView
				title={t("authorize.problem.failed.title")}
				description={t("authorize.problem.failed.description")}
				action={{
					label: t("authorize.problem.failed.action"),
					href: routes.authorize.href(),
				}}
			/>
		</StoryPage>
	),
	tooManyAttempts: () => (
		<StoryPage>
			<NoticeView title={t("limited.title")} description={t("limited.description")} action={null} />
		</StoryPage>
	),
	quieterWayOn: () => (
		<StoryPage>
			<NoticeView
				title={t("recover.none.title")}
				description={t("recover.none.description")}
				action={{ label: t("recover.none.action"), href: routes.recover.index.href() }}
				links={[{ label: t("recover.back"), href: routes.authorize.href() }]}
			/>
		</StoryPage>
	),
	quietWaysOnly: () => (
		<StoryPage>
			<NoticeView
				title={t("password.sent.title")}
				description={t("password.sent.description")}
				action={null}
				links={[
					{ label: t("password.sent.otherAddress"), href: routes.password.forgot.index.href() },
					{ label: t("password.forgot.back"), href: routes.authorize.href() },
				]}
			/>
		</StoryPage>
	),
	nothingLeft: () => (
		<StoryPage>
			<NoticeView
				title={t("keepAccount.left.title")}
				description={t("keepAccount.left.description", { date: formatMoment(DELETES_AT, "en") })}
				action={null}
			/>
		</StoryPage>
	),
} satisfies Stories;
