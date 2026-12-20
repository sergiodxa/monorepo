/**
 * The route contract: the game's page and the health report. Controllers and links build URLs
 * with `routes.<name>.href()`, so a pattern changes here and nowhere else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { get, route } from "remix/routes";

/** The game at `/`, and `/health` for uptime probes. */
export default route({
	game: get("/"),
	health: get("/health"),
});
