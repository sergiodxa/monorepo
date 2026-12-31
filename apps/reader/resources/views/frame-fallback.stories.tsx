/**
 * Stories of what stands where a piece of a page failed to arrive, with a short sentence and a
 * long one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES } from "~/app/test/stories";
import FrameFallback from "~/resources/views/frame-fallback";

export default {
	missing: () => (
		<FrameFallback
			message={STORY_INTL.t("frame.failed")}
			retryLabel={STORY_INTL.t("frame.retry")}
			retryHref="/reading"
		/>
	),
	inSpanish: () => (
		<FrameFallback
			message={STORY_INTL_ES.t("frame.failed")}
			retryLabel={STORY_INTL_ES.t("frame.retry")}
			retryHref="/reading"
		/>
	),
} satisfies Stories;
