/**
 * `GET /`: the game. The server renders the document and the island's empty shell; the
 * browser draws the art, renders the sounds and runs the game, so the request reads no state
 * and every player keeps their own character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { SITE_NAME } from "~/config/constants";
import { Game } from "~/resources/components/game/game";
import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

export default createAction(routes.game, (ctx) =>
	ctx.render(
		<DocumentLayout assets={ctx.assets} hydrates>
			<Game title={SITE_NAME} />
		</DocumentLayout>,
	),
);
