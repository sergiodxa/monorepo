/**
 * A band of Wakaba's landing, what stays on the phone and in iCloud, in each language it is
 * written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { wakabaBand } from "~/app/test/story-bands";
import { Privacy } from "~/resources/views/wakaba/landing/privacy";

export default {
	english: () => wakabaBand(<Privacy />),
	spanish: () => wakabaBand(<Privacy />, "es-AR"),
} satisfies Stories;
