/**
 * The home page's opening: who writes here and where to subscribe.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Intro } from "~/resources/views/feed/intro";

export default {
	intro: () => <Intro />,
} satisfies Stories;
