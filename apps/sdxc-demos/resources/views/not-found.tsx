/**
 * The page an address that matches nothing answers with: what happened and the way back to the
 * start.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { LinkButton } from "@sdxc/ui";

import { SHOWCASE_URL } from "~/config/constants";

/** The missing page's message and its way home. */
export default function NotFoundView(_handle: Handle) {
	return () => {
		return (
			<main mix={[vstack({ gap: 5, align: "center", justify: "center" }), p(24, 5)]}>
				<h1 mix={[m(0), text("3xl")]}>Not found</h1>
				<p mix={[m(0), text("base"), fg("neutral")]}>The requested page does not exist.</p>
				<LinkButton href={SHOWCASE_URL}>Back to the showcase</LinkButton>
			</main>
		);
	};
}
