/**
 * The header's way into the search: an icon on a phone, a labelled pill with its shortcut on a
 * wide screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { SearchTrigger } from "~/resources/components/search-trigger";

export default {
	trigger: () => <SearchTrigger />,
} satisfies Stories;
