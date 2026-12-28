/**
 * The route contract: the game's page, the only address the Worker answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { get, route } from "remix/routes";

/** The game at `/game`. */
export default route({ game: get("/game") });
