/**
 * The chest at home, which opens when the character uses it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { ChestMenu } from "../chest-menu";

/** The dialog of the chest. */
const CHEST_ID = "chest-menu";

/** Shows the chest while it is open. */
export function ChestView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { engine, stash, t } = play;
		if (!engine.storing) return null;
		return <ChestMenu id={id} t={t} progress={engine.progress} says={stash.says()} />;
	};
}

/** The chest at home. */
export const CHEST_SCREEN: Screen = {
	id: CHEST_ID,
	View: ChestView,
	isCalled: ({ engine }) => engine.storing,
	opened: ({ stash }) => stash.open(),
	left: ({ stash }) => stash.leave(),
	offer: ({ stash }, id) => stash.move(id),
	hold: ({ stash }, id, hand) => stash.hold(id, hand),
	intents: {
		"store-all": ({ stash }) => stash.moveAll("chest"),
		"take-all": ({ stash }) => stash.moveAll("bag"),
		"store-coins": ({ stash }) => stash.moveCoins("chest"),
		"take-coins": ({ stash }) => stash.moveCoins("bag"),
	},
};
