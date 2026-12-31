/**
 * A band of Wakaba's landing, the guided tour of a day's path, a rail beside a screen or a row of
 * cards, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { wakabaBand } from "~/app/test/story-bands";
import { PathBand } from "~/resources/views/wakaba/path";

export default {
	english: () => wakabaBand(<PathBand />),
	spanish: () => wakabaBand(<PathBand />, "es-AR"),
} satisfies Stories;
