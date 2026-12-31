/**
 * The landing whole, with the catalog it sells, over its wash and grid. Each section shows its own
 * states beside it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { OPERATIONS } from "~/config/catalog";
import HomeView from "~/resources/views/home";

export default {
	usual: () => <HomeView operations={OPERATIONS} />,
} satisfies Stories;
