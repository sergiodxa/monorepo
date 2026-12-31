/**
 * A band of Encore's landing, the last call, in each language it is written in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { encoreBand } from "~/app/test/story-bands";
import { Download } from "~/resources/views/encore/landing/download";

export default {
	english: () => encoreBand(<Download />),
	spanish: () => encoreBand(<Download />, "es-AR"),
	japanese: () => encoreBand(<Download />, "ja"),
} satisfies Stories;
