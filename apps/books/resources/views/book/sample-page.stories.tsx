/**
 * The first page of the free chapter, as the book prints it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_COPY } from "~/app/test/stories";
import SamplePage from "~/resources/views/book/sample-page";

export default {
	usual: () => <SamplePage page={STORY_COPY.sample.page} />,
} satisfies Stories;
