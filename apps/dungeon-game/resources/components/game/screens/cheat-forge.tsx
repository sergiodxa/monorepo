/**
 * The equipment the cheats make, over their menu, with the window where a piece is given its shape.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { objectionTo } from "~/app/services/game/cheats/cheats";
import { materialsAt, piecesByGroup, raritiesFor } from "~/app/services/game/cheats/forge";
import { capacityOf } from "~/app/services/game/inventory";
import { effectsFor, materialsFor } from "~/app/services/game/loot";
import { EFFECTS, RARITIES } from "~/app/services/game/types";
import { CHEAT_FORGE_ID, CHEAT_WINDOWS } from "~/app/services/play/cheat-ids";

import type { ForgeChoices } from "../cheat-forge-menu";

import { ForgeMenu, PieceWindow } from "../cheat-forge-menu";
import { STEPS } from "../cheat-windows";

import type { Answer } from "./cheat-answers";

import { answersOf, uses } from "./cheat-answers";

/** What can be chosen about the piece in sight. */
function choicesOf({ desk }: Play): ForgeChoices {
	let { cheat } = desk.forge;
	let { level, material } = cheat.request;
	if (cheat.kind === "named") {
		return { level, material, materials: materialsAt(cheat.request.unique, level), craft: null };
	}
	let { request } = cheat;
	return {
		level,
		material,
		materials: materialsFor(request.piece),
		craft: {
			request,
			rarities: raritiesFor(request.piece),
			effects: effectsFor(request.piece),
		},
	};
}

/** Shows the list while it is open, and the window of the piece in sight. */
export function CheatForgeView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { desk, engine, t } = play;
		let { forge } = desk;
		if (!forge.isOpen) return null;
		let { gear } = engine.progress;
		let { piece } = forge;
		let bag = { count: engine.progress.bag.items.length, most: capacityOf(engine.progress, "bag") };
		return (
			<>
				<ForgeMenu
					id={id}
					t={t}
					part={forge.part}
					bag={bag}
					groups={forge.groups}
					chosen={forge.chosen}
					piece={piece}
					gear={gear}
				/>
				<PieceWindow
					id={CHEAT_WINDOWS.piece}
					t={t}
					piece={piece}
					gear={gear}
					choices={choicesOf(play)}
					bag={bag}
					refusal={objectionTo(engine, forge.cheat)}
				/>
			</>
		);
	};
}

/** Every material some kind of piece can be made of. */
const MATERIALS = [...new Set(Object.values(piecesByGroup()).flat().flatMap(materialsFor))];

/** What each button does, by its `intent`. */
const ANSWERS: ReadonlyArray<readonly [string, Answer]> = [
	["cheat-forge-make", uses(({ desk }) => desk.forge.cheat)],
	...STEPS.floor.map((by): [string, Answer] => [
		`cheat-forge-by-${by}`,
		({ desk }) => desk.forge.moveLevel(by),
	]),
	...MATERIALS.map((material): [string, Answer] => [
		`cheat-material-${material}`,
		({ desk }) => desk.forge.pickMaterial(material),
	]),
	...RARITIES.map((rarity): [string, Answer] => [
		`cheat-rarity-${rarity}`,
		({ desk }) => desk.forge.pickRarity(rarity),
	]),
	...EFFECTS.map((effect): [string, Answer] => [
		`cheat-effect-${effect}`,
		({ desk }) => desk.forge.flipEffect(effect),
	]),
];

/** The equipment the cheats make. */
export const CHEAT_FORGE_SCREEN: Screen = {
	id: CHEAT_FORGE_ID,
	View: CheatForgeView,
	opened: ({ desk }) => desk.forge.open(),
	left: ({ desk }) => desk.forge.leave(),
	change: ({ desk }, { name, value }) => {
		if (name === "section") void desk.forge.turnTo(value);
	},
	point: ({ desk }, { value }) => desk.forge.follow(value),
	offer: ({ desk }, id) => void desk.forge.take(id),
	intents: answersOf(ANSWERS),
};
