/**
 * The way out of a sign-in for somebody else, among the quiet links under a step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Link } from "@sdxc/ui";

import { STORY_CONTEXT } from "~/app/test/stories";
import OtherAccount from "~/resources/components/other-account";
import { FlowFooter } from "~/resources/layouts/flow";
import routes from "~/routes/web";

/** The app's own words. */
const { t } = STORY_CONTEXT.intl;

export default {
	footer: () => (
		<FlowFooter>
			<Link href={routes.twoStep.index.href()} color="neutral">
				{t("twoStep.verify.useRecovery")}
			</Link>
			<OtherAccount>{t("twoStep.otherAccount")}</OtherAccount>
		</FlowFooter>
	),
} satisfies Stories;
