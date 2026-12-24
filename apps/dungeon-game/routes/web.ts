/**
 * The route contract: the game's page, the health report and the pictures of the wiki. Controllers and links
 * build URLs with `routes.<name>.href()`, so a pattern changes here and nowhere else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { get, route } from "remix/routes";

/** The game at `/`, `/health` for uptime probes, and the wiki's logo and pictures of enemies and items. */
export default route({
	game: get("/"),
	health: get("/health"),
	wikiLogo: get("/images/wiki/logo.png"),
	enemyPicture: get("/images/enemies/:species/:posture.png"),
	itemPicture: get("/images/items/:item.png"),
});
