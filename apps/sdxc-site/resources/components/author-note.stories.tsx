/**
 * The line under a docs page that credits its author.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import AuthorNote from "~/resources/components/author-note";

export default {
	usual: () => <AuthorNote />,
} satisfies Stories;
