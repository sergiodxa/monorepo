/**
 * Every JSON Schema the site serves, in the order `/schemas` lists them. The page and its
 * tests read this list alone, so publishing a schema is one entry here beside its route, and
 * publishing a version is one more address in the entry's `hrefs`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import routes from "~/routes/web";

/** One published schema, as `/schemas` lists it. */
export interface PublishedSchema {
	name: string;
	/** One sentence saying what a document that matches the schema is. */
	description: string;
	/** The workspace directory of the package that ships it, which names its `/pkg` page. */
	package: string;
	/** The path of every version, newest first; each keeps accepting every file it ever accepted. */
	hrefs: string[];
}

/** The schemas by name. */
export const PUBLISHED_SCHEMAS: PublishedSchema[] = [
	{
		name: "Health report",
		description: "The application/health+json report a service answers its health check with.",
		package: "health",
		hrefs: [routes.schemas.health.href()],
	},
	{
		name: "Pixel art",
		description: "A bitmap or an animated sprite stored as JSON.",
		package: "pixel-art",
		hrefs: [routes.schemas.pixelArt.href()],
	},
	{
		name: "sdxc configuration",
		description: "The .config/sdxc.jsonc file that sets up the sdxc command line in a project.",
		package: "kit",
		hrefs: [routes.schemas.kitConfig.href()],
	},
	{
		name: "sdxc lock file",
		description:
			"One line of .config/sdxc.lock.jsonl, where the sdxc command line keeps its state.",
		package: "kit",
		hrefs: [routes.schemas.kitLock.href()],
	},
];
