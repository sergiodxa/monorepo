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

import { gemsIn } from "~/app/services/game/gems";
import { isEquipment } from "~/app/services/game/items";
import { settleFocus } from "~/app/services/play/focus";
import { improvementNote } from "~/app/services/play/gem-words";
import { sheetOf } from "~/app/services/play/item-words";
import { itemName } from "~/app/services/play/items";
import { PAUSE_ID } from "~/app/services/play/screen";

import { Question } from "../game-dialog";
import { GemMenu } from "../gem-menu";
import { InventoryMenu, ItemQuestion } from "../inventory-menu";

/** The dialog of the inventory. */
export const INVENTORY_ID = "inventory-menu";

/** What can be done with the item chosen. */
const ITEM_ID = "inventory-item";

/** The question before throwing something away for good. */
const DISCARD_ID = "inventory-question";

/** What gems would make of the item chosen. */
const GEM_ID = "inventory-gems";

/** The question before spending the gems. */
const SPEND_ID = "inventory-spend";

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
		let { belongings, engine, improving, overlay, playthrough, t } = play;
		if (!belongings.isOpen) return null;
		let { chosen, discarded, options } = belongings;
		let { progress, shards } = engine;
		let { offer, pick, says } = improving;
		let told = says === "" ? options : { ...options, notes: [says, ...options.notes] };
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
					options={told}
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
				{offer === null ? null : (
					<>
						<GemMenu id={GEM_ID} t={t} item={offer.item} step={offer.step} />
						<Question
							id={SPEND_ID}
							title={t("gems.ask.title", { count: offer.step.cost })}
							note={improvementNote(t, offer.item, {
								step: offer.step,
								pick,
								has: gemsIn(progress),
							})}
							cancel={t("gems.ask.cancel")}
							confirm={t("gems.ask.confirm")}
							intent="spend-gems"
						/>
					</>
				)}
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

/** Shows the properties to pick from, or asks at once where only the floor of the piece changes. */
async function improve(play: Play): Promise<void> {
	let hasChoices = play.improving.start();
	await play.update();
	play.screens.show(hasChoices ? GEM_ID : SPEND_ID);
}

/** Asks before spending the gems on one of the properties offered. */
async function consider(play: Play, index: number): Promise<void> {
	play.improving.consider(index);
	await play.update();
	play.screens.show(SPEND_ID);
}

/**
 * Spends the gems and goes back to the piece, whose window tells what it is now. With nothing left to
 * improve the pointer goes to the way back, so one press too many changes nothing.
 */
async function spend(play: Play): Promise<void> {
	play.screens.close(SPEND_ID);
	play.screens.close(GEM_ID);
	play.improving.spend();
	await play.update();
	settleFocus(`button[commandfor="${ITEM_ID}"]`);
}

/** The inventory. */
export const INVENTORY_SCREEN: Screen = {
	id: INVENTORY_ID,
	View: InventoryView,
	opened: ({ belongings }) => belongings.open(),
	left: ({ belongings }) => belongings.leave(),
	offer: async (play, id) => {
		play.improving.forget();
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
		improve: (play) => void improve(play),
		"gem-0": (play) => void consider(play, 0),
		"gem-1": (play) => void consider(play, 1),
		"spend-gems": (play) => void spend(play),
		discard: ({ belongings, screens }) => {
			screens.close(DISCARD_ID);
			screens.close(ITEM_ID);
			belongings.letGo();
		},
	},
};
