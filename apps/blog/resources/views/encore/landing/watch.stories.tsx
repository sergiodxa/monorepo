/**
 * A band of Encore's landing, the Apple Watch remote, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { encoreBand } from "~/app/test/story-bands";
import { WatchBand } from "~/resources/views/encore/landing/watch";

export default {
	english: () => encoreBand(<WatchBand />),
	spanish: () => encoreBand(<WatchBand />, "es-AR"),
	japanese: () => encoreBand(<WatchBand />, "ja"),
} satisfies Stories;
