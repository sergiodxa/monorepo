/**
 * The three ways a product reaches its buyer, each behind its own icon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { FulfilmentNote } from "./fulfilment-note.js";

export default {
	kinds: () => (
		<div mix={css({ display: "grid", gap: "0.75rem", justifyItems: "start" })}>
			<FulfilmentNote kind="download">Instant download · PDF, 300 dpi</FulfilmentNote>
			<FulfilmentNote kind="ships">Ships in 3–5 days, rolled in a tube</FulfilmentNote>
			<FulfilmentNote kind="pickup">Pick up at the Leeds studio</FulfilmentNote>
		</div>
	),
} satisfies Stories;
