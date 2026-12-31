/**
 * The opening of the apps showcase, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { appsFor } from "~/app/services/apps-page";
import { showcaseBand } from "~/app/test/story-bands";
import { Hero } from "~/resources/views/apps/hero";

export default {
	english: () => showcaseBand(<Hero page={appsFor("en")} />, "en"),
	spanish: () => showcaseBand(<Hero page={appsFor("es-AR")} />, "es-AR"),
} satisfies Stories;
