/**
 * The landing's first viewport, set at the foot of the window.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import Hero from "~/resources/views/home/hero";

export default {
	usual: () => <Hero />,
} satisfies Stories;
