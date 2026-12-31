/**
 * Stories of what a list says when the page a link asked for is gone, in English and in
 * Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_INTL, STORY_INTL_ES } from "~/app/test/stories";
import StalePlace from "~/resources/views/reading/stale-place";

export default {
	stalePlace: () => <StalePlace intl={STORY_INTL} href="/reading" />,
	inSpanish: () => <StalePlace intl={STORY_INTL_ES} href="/reading" />,
} satisfies Stories;
