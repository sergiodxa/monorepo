/**
 * A band of Wakaba's landing, the bonsai that grows with the days practised, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { wakabaBand } from "~/app/test/story-bands";
import { BonsaiBand } from "~/resources/views/wakaba/bonsai";

export default {
	english: () => wakabaBand(<BonsaiBand />),
	spanish: () => wakabaBand(<BonsaiBand />, "es-AR"),
} satisfies Stories;
