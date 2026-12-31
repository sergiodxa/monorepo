/**
 * A band of Encore's landing, what stays on the phone, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { encoreBand } from "~/app/test/story-bands";
import { Privacy } from "~/resources/views/encore/landing/privacy";

export default {
	english: () => encoreBand(<Privacy />),
	spanish: () => encoreBand(<Privacy />, "es-AR"),
	japanese: () => encoreBand(<Privacy />, "ja"),
} satisfies Stories;
