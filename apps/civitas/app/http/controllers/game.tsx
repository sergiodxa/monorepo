/**
 * `GET /`: the game. The server renders the document and the island's empty shell; the
 * browser starts the simulation in a Web Worker and the island draws it, so the request
 * reads no state and every visitor plays their own city.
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
