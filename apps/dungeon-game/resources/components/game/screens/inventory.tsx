/**
 * The inventory, which the pause opens. An item chosen opens what can be done with it, and throwing it
 * away where it would be lost is asked about first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Item } from "~/app/services/game/types";
import type { Play } from "~/app/services/play/play";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { isEquipment } from "~/app/services/game/items";
import { sheetOf } from "~/app/services/play/item-words";
import { itemName } from "~/app/services/play/items";
import { PAUSE_ID } from "~/app/services/play/screen";

import { Question } from "../game-dialog";
import { InventoryMenu, ItemQuestion } from "../inventory-menu";

/** The dialog of the inventory. */
export const INVENTORY_ID = "inventory-menu";

/** What can be done with the item chosen. */
const ITEM_ID = "inventory-item";

/** The question before throwing something away for good. */
const DISCARD_ID = "inventory-question";

/** What each property of an item does, in a sentence. */
function aboutOf({ t }: Play, item: Item | null): string[] {
	if (item === null || !isEquipment(item)) return [];
	return item.properties.map(
		({ effect }) => `${t(`items.effects.${effect}`)}: ${t(`items.about.${effect}`)}`,
	);
}

/** Shows the inventory while it is open, with what it opens over it. */
export function InventoryView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { belongings, engine, overlay, playthrough, t } = play;
		if (!belongings.isOpen) return null;
		let { chosen, discarded, options } = belongings;
		let { progress, shards } = engine;
		return (
			<>
				<InventoryMenu
					id={id}
					t={t}
					progress={progress}
					shards={shards}
					pictures={playthrough.pictures}
					arms={playthrough.artwork?.arms}
					paint={playthrough.look.paint}
				/>
				<ItemQuestion
					key={`item-${chosen?.id}`}
					id={ITEM_ID}
					t={t}
					sheet={chosen === null ? null : sheetOf(t, progress.gear, chosen)}
					about={aboutOf(play, chosen)}
					options={options}
					device={overlay.shown.device}
				/>
				<Question
					id={DISCARD_ID}
					title={t("belongings.askTitle")}
					note={discarded === null ? "" : t("belongings.askNote", { item: itemName(t, discarded) })}
					cancel={t("belongings.keep")}
					confirm={t("belongings.discard")}
					intent="discard"
				/>
			</>
		);
	};
}

/** Lets go of the item chosen, or asks first where it would be lost. */
async function drop(play: Play, isOne: boolean): Promise<void> {
	let { belongings, screens } = play;
	if (belongings.drop(isOne) === "done") {
		screens.close(ITEM_ID);
		return;
	}
	await play.update();
	screens.show(DISCARD_ID);
}

/** The inventory. */
export const INVENTORY_SCREEN: Screen = {
	id: INVENTORY_ID,
	View: InventoryView,
	opened: ({ belongings }) => belongings.open(),
	left: ({ belongings }) => belongings.leave(),
	offer: async (play, id) => {
		if (!play.belongings.choose(id)) return;
		await play.update();
		play.screens.show(ITEM_ID);
	},
	hold: ({ belongings }, id, hand) => {
		if (belongings.choose(id)) belongings.hold(hand);
	},
	intents: {
		inventory: ({ screens }) => void screens.open(INVENTORY_ID),
		equip: ({ belongings, screens }) => {
			screens.close(ITEM_ID);
			belongings.equip();
		},
		"hold-left": ({ belongings, screens }) => {
			screens.close(ITEM_ID);
			belongings.hold("left");
		},
		"hold-right": ({ belongings, screens }) => {
			screens.close(ITEM_ID);
			belongings.hold("right");
		},
		"take-off": ({ belongings, screens }) => {
			screens.close(ITEM_ID);
			belongings.takeOff();
		},
		read: (play) => {
			if (!play.belongings.read()) return;
			play.screens.close(ITEM_ID);
			play.screens.close(INVENTORY_ID);
			play.screens.close(PAUSE_ID);
			void play.update();
		},
		drop: (play) => void drop(play, false),
		"drop-one": (play) => void drop(play, true),
		discard: ({ belongings, screens }) => {
			screens.close(DISCARD_ID);
			screens.close(ITEM_ID);
			belongings.letGo();
		},
	},
};
