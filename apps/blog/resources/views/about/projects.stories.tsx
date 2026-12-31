/**
 * The about page's projects, in each language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { aboutPage } from "~/app/test/story-author";
import { Projects } from "~/resources/views/about/projects";

const ENGLISH = aboutPage("en");

const SPANISH = aboutPage("es-AR");

export default {
	english: () => <Projects title={ENGLISH.labels.projects} projects={ENGLISH.projects} />,
	spanish: () => <Projects title={SPANISH.labels.projects} projects={SPANISH.projects} />,
} satisfies Stories;
