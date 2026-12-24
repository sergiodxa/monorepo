/**
 * `wiki check`: broken links, invalid pages and theme problems of the game's wiki, and any building, policy,
 * group of settings or technology without a page. It reads and changes nothing, and exits 1 on an error.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { checkHandler } from "@sdxc/wiki/commands";

import { wiki } from "~/app/initializers/wiki";
import { catalogSlugs } from "~/app/services/wiki/catalog";

/** Answers {@link checkHandler}'s report over the pages players read. */
export default checkHandler(wiki, { ids: catalogSlugs() });
