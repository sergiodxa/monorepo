/**
 * The pills of the header's navigation: a plain one, the one of the current page, and the round
 * one that holds an icon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { SearchIcon } from "@sdxc/icons";
import { flexWrap, hstack } from "@sdxc/u/layout";

import { NavPill } from "~/resources/components/nav-pill";

export default {
	pills: () => (
		<nav aria-label="Main" mix={[hstack({ gap: 2, align: "center" }), flexWrap("wrap")]}>
			<NavPill href="/">Home</NavPill>
			<NavPill href="/articles" active>
				Articles
			</NavPill>
			<NavPill href="/search" shape="round" aria-label="Search">
				<SearchIcon size={16} />
			</NavPill>
		</nav>
	),
} satisfies Stories;
