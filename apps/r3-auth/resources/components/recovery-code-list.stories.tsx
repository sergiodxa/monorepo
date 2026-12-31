/**
 * New recovery codes with the buttons that copy and print them, in an account page's width and in a
 * sign-in step's. Printing the story gives the paper version.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { maxIs } from "@sdxc/u/size";

import { STORY_CONTEXT } from "~/app/test/stories";
import RecoveryCodeList from "~/resources/components/recovery-code-list";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

/** Ten codes shaped as the issued ones. */
const CODES = Array.from({ length: 10 }, (_, index) => `SAMPL-CODE${index}`);

/** The words around the codes, on the screen and on paper. */
const LABELS = {
	list: t("twoStep.codes.list"),
	copy: t("twoStep.codes.copy"),
	copied: t("twoStep.copied"),
	print: t("twoStep.codes.print"),
	sheet: {
		service: t("twoStep.codes.sheet.service"),
		title: t("twoStep.codes.sheet.title", { address: "ada@example.com" }),
		created: t("twoStep.codes.sheet.created", { date: "December 10, 2026" }),
		instructions: t("twoStep.codes.sheet.instructions"),
	},
};

export default {
	wide: () => <RecoveryCodeList codes={CODES} labels={LABELS} />,
	narrow: () => (
		<div mix={maxIs("21rem")}>
			<RecoveryCodeList codes={CODES} labels={LABELS} />
		</div>
	),
} satisfies Stories;
