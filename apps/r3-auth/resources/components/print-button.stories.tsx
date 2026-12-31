/**
 * The button that prints a page's codes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_CONTEXT } from "~/app/test/stories";
import { PrintButton } from "~/resources/components/print-button";

export default {
	button: () => <PrintButton label={STORY_CONTEXT.intl.t("twoStep.codes.print")} />,
} satisfies Stories;
