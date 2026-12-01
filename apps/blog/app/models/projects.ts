/**
 * Projects: topics drawn as blueprints in the Workshop, each an app, library or experiment
 * the author builds, gathering the releases, articles, tutorials and notes filed in it. An
 * archived project moves to the Attic and keeps its page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { field } from "@sdxc/data-model";

import { Topics } from "./topics";

/** What a project is, which picks the drawing its blueprint shows. */
export const PROJECT_KINDS = ["application", "library", "experiment", "game"] as const;

/** Where a project stands; `archived` files it in the Attic. */
export const PROJECT_STATUSES = ["active", "maintained", "paused", "archived"] as const;

export const Projects = Topics.extend("project", {
	meta: {
		kind: field.enum(PROJECT_KINDS).default("library"),
		status: field.enum(PROJECT_STATUSES).default("active"),
		/** The logo's URL, absolute or a path on this site. */
		logo: field.text(),
		repository: field.url(),
		website: field.url(),
	},
});

/** A project, as reads return it. */
export type Project = ModelRow<typeof Projects>;

export default Projects;
