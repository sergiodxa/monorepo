/**
 * The résumé in each of its languages, on screen; `--print` shows the sheet it prints as.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { resumeFor } from "~/app/services/resume";
import { renderPage } from "~/app/test/stories";
import { ResumeView } from "~/resources/views/resume";

export default {
	english: () => renderPage(ResumeView, { resume: resumeFor("en") }),
	spanish: () => renderPage(ResumeView, { resume: resumeFor("es-AR") }),
} satisfies Stories;
