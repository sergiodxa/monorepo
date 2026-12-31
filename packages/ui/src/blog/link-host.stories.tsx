/**
 * The site a link goes to, as small text, as a chip and with words of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { flexWrap, hstack } from "@sdxc/u/layout";

import { LinkHost } from "./link-host.js";

export default {
	variants: () => (
		<div mix={[hstack({ gap: 6, align: "center" }), flexWrap()]}>
			<LinkHost href="https://www.example.com/notes/on-caching" />
			<LinkHost href="https://docs.example.org/guide" variant="chip" />
			<LinkHost href="https://www.example.com/notes/on-caching">Visit example.com</LinkHost>
		</div>
	),
} satisfies Stories;
