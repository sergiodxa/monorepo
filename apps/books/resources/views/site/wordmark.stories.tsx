/**
 * The book's wordmark, on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_COPY, STORY_LINKS } from "~/app/test/stories";
import Wordmark from "~/resources/views/site/wordmark";

export default {
	usual: () => <Wordmark href={STORY_LINKS.landing} title={STORY_COPY.shortTitle} />,
} satisfies Stories;
