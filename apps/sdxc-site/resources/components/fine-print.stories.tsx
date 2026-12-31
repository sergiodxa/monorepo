/**
 * The quiet line under a claim that says what it rests on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import FinePrint from "~/resources/components/fine-print";

export default {
	usual: () => <FinePrint>Counted from the packages published today.</FinePrint>,
} satisfies Stories;
