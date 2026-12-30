/**
 * The screen where a new character is made. Nothing is lost by leaving it: a game it replaces goes
 * only when the player begins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Look } from "~/app/services/game/look";
import type { Entrance } from "~/app/services/play/entrance";
import type { LookPart } from "~/app/services/play/look-parts";
import type { Play } from "~/app/services/play/play";
import type { Control, Screen, ScreenProps } from "~/app/services/play/screen";

import { CREATION_ID } from "~/app/services/play/entrance";
import { pointTo } from "~/app/services/play/focus";
import { LOOK_PARTS, partNamed, pickLook } from "~/app/services/play/look-parts";
import { RUN_ID } from "~/app/services/play/run";

import { CharacterCreation, PART_INTENT } from "../character-creation";
import { KEEP_INTENT, LIST_INTENT } from "../look-editor";
import { Choice } from "../menu";
import { SIDES } from "../turntable";

/** Shows the character being created, while there is one. */
export function CreationView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { draft } = play.entrance;
		if (draft === null || draft.isSeated) return null;
		let { t } = play;
		return (
			<CharacterCreation
				id={id}
				t={t}
				title={t("create.title")}
				note={t("create.note")}
				parts={LOOK_PARTS}
				look={draft.look}
				tried={draft.tried}
				pictures={draft.pictures}
				part={draft.part}
				isOpen={draft.isOpen}
				facing={draft.facing}
				device={play.overlay.shown.device}
			>
				<Choice intent="shuffle">{t("create.random")}</Choice>
				<Choice intent="restore" isIdle={draft.past.length === 0}>
					{t("create.previous")}
				</Choice>
				<Choice intent="begin">{t("create.begin")}</Choice>
				<Choice intent="back">{t("title.cancel")}</Choice>
			</CharacterCreation>
		);
	};
}

/** Goes into the options of a part, with the pointer on the one in use. */
async function openPart(play: Play, part: LookPart): Promise<void> {
	void play.entrance.tryOn(part, null);
	await play.update();
	pointTo(`[data-part="${part}"][aria-checked="true"]`);
}

/** Goes back to the row of the part that is open, answering whether one was. */
export function closePart(play: Play): boolean {
	let { draft } = play.entrance;
	if (draft === null || !draft.isOpen) return false;
	let { part } = draft;
	void play.entrance.point(part);
	void play.update().then(() => pointTo(`button[value="${PART_INTENT}${part}"]`));
	return true;
}

/** Follows the pointer: an option is tried on, and the rest of what is beside the list tries on nothing. */
export function followPointer({ entrance }: Play, control: Control): void {
	if (entrance.draft === null || control.name === "facing") return;
	let part = partNamed(control.dataset.part);
	if (part !== null) void entrance.tryOn(part, control.dataset.value ?? null);
	else if (control.type === "checkbox" || control.value === LIST_INTENT)
		void entrance.tryOn(entrance.draft.part, null);
	else void entrance.point(partNamed(control.value.slice(PART_INTENT.length)));
}

/** Keeps the option of a button, with the pointer on it whatever pressed it. */
function keep({ entrance }: Play, button: HTMLButtonElement): void {
	if (button !== document.activeElement) button.focus();
	let { part, value } = button.dataset;
	if (entrance.draft === null || part === undefined || value === undefined) return;
	void entrance.change(pickLook(entrance.draft.look, part, value));
}

/** Changes the whole look at once from the list, so no option stays under the frame. */
function redraw({ entrance }: Play, button: HTMLButtonElement, how: "shuffle" | "restore"): void {
	if (button !== document.activeElement) button.focus();
	void entrance[how]();
}

/**
 * Puts on or takes off one of the details that go with anything. It goes by the look and not by the switch,
 * which the page may have written again since it was pressed.
 */
function flip(entrance: Entrance, name: string): void {
	if (entrance.draft === null) return;
	let { look } = entrance.draft;
	void entrance.change(pickLook(look, name, look[name as keyof Look] !== true));
}

/** Turns the character to a side, or puts one of the details on or off. */
export function changeField({ entrance }: Play, field: HTMLInputElement): void {
	let side = SIDES.find((one) => field.name === "facing" && one === field.value);
	if (side !== undefined) entrance.turn(side);
	else if (field.type === "checkbox") flip(entrance, field.name);
}

/** The creation of a character. */
export const CREATION_SCREEN: Screen = {
	id: CREATION_ID,
	View: CreationView,
	stepBack: closePart,
	left: ({ entrance }) => entrance.forget(),
	point: followPointer,
	change: changeField,
	intents: {
		...Object.fromEntries(
			LOOK_PARTS.map((part) => [PART_INTENT + part, (play: Play) => void openPart(play, part)]),
		),
		[KEEP_INTENT]: keep,
		[LIST_INTENT]: closePart,
		shuffle: (play, button) => redraw(play, button, "shuffle"),
		restore: (play, button) => redraw(play, button, "restore"),
		begin: ({ run, screens }) => {
			run.choose();
			void screens.open(RUN_ID);
		},
	},
};
