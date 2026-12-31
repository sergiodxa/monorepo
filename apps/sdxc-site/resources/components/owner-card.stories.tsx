/**
 * The author's name as it reads inside a sentence.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import OwnerCard from "~/resources/components/owner-card";

export default {
	inASentence: () => (
		<p>
			Written by <OwnerCard />, in the open.
		</p>
	),
} satisfies Stories;
