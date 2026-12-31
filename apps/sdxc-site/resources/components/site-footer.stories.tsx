/**
 * The footer that closes every page outside the docs shell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import SiteFooter from "~/resources/components/site-footer";

export default {
	usual: () => <SiteFooter />,
} satisfies Stories;
