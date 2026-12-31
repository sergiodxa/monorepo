/**
 * The footer of every page of the blog, with all its columns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { BlogFooter } from "~/resources/components/blog-footer";

export default {
	footer: () => <BlogFooter />,
} satisfies Stories;
