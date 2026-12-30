/**
 * The Collection at home, which opens when the character uses its showcase.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { CollectionMenu } from "../collection-menu";

/** The dialog of the Collection. */
const COLLECTION_ID = "collection-menu";

/** Shows the Collection while the character is at its showcase. */
export function CollectionView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { engine, showcase, t } = play;
		if (!engine.admiring) return null;
		return <CollectionMenu id={id} t={t} progress={engine.progress} says={showcase.says()} />;
	};
}

/** The Collection. */
export const COLLECTION_SCREEN: Screen = {
	id: COLLECTION_ID,
	View: CollectionView,
	isCalled: ({ engine }) => engine.admiring,
	opened: ({ showcase }) => showcase.open(),
	left: ({ showcase }) => showcase.leave(),
	offer: ({ showcase }, id) => showcase.use(id),
	hold: ({ showcase }, id, hand) => showcase.hold(id, hand),
	intents: { "collect-all": ({ showcase }) => showcase.storeAll() },
};
