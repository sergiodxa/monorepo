/**
 * The recovery codes a person saves right after setting two-step sign-in up, shown only this once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT, STORY_NOW, StoryPage } from "~/app/test/stories";
import RecoveryCodesView from "~/resources/views/two-step/recovery-codes";

const { t } = STORY_CONTEXT.intl;

/** As many codes as an account gets, each one plainly made up. */
const CODES = [
	"sampl-aaaaa",
	"sampl-bbbbb",
	"sampl-ccccc",
	"sampl-ddddd",
	"sampl-eeeee",
	"sampl-fffff",
	"sampl-ggggg",
	"sampl-hhhhh",
	"sampl-jjjjj",
	"sampl-kkkkk",
];

/** The day the codes print with. */
const TODAY = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(
	STORY_NOW,
);

export default {
	shownOnce: () => (
		<StoryPage>
			<RecoveryCodesView
				app={{ name: "Reader", logoUrl: null }}
				title={t("twoStep.codes.title")}
				description={t("twoStep.codes.description")}
				codes={CODES}
				labels={{
					list: t("twoStep.codes.list"),
					copy: t("twoStep.codes.copy"),
					copied: t("twoStep.copied"),
					print: t("twoStep.codes.print"),
					sheet: {
						service: t("twoStep.codes.sheet.service"),
						title: t("twoStep.codes.sheet.title", { address: "ada@example.com" }),
						created: t("twoStep.codes.sheet.created", { date: TODAY }),
						instructions: t("twoStep.codes.sheet.instructions"),
					},
					submit: t("twoStep.codes.submit"),
				}}
			/>
		</StoryPage>
	),
} satisfies Stories;
