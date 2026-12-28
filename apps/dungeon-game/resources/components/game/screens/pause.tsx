/**
 * The screen that stops the game, shows the character and saves the playthrough. Leaving a trip halfway
 * loses what came after its last save, so that is asked about first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { CHEATS_ID } from "~/app/services/play/cheat-desk";
import { PAD } from "~/app/services/play/input";
import { hasSpells } from "~/app/services/play/magic-view";
import { PAUSE_ID } from "~/app/services/play/screen";

import { Question } from "../game-dialog";
import { PauseMenu } from "../pause-menu";

import { GROWTH_ID } from "./growth";
import { JOBS_ID } from "./jobs";
import { JOURNAL_ID } from "./journal";
import { LETTERS_ID } from "./letters";
import { OPTIONS_ID } from "./options";
import { SPELLS_ID } from "./spells";

/** The question before leaving a trip halfway. */
const LEAVE_ID = "leave-trip";

/** Shows the pause of the game in progress, with its question. */
export function PauseView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { engine, overlay, playthrough, saving, settings, t } = play;
		return (
			<>
				<PauseMenu
					isTouch={overlay.shown.device === "touch"}
					id={id}
					t={t}
					progress={engine.progress}
					muted={settings.isSilenced}
					pictures={playthrough.pictures}
					arms={playthrough.artwork?.arms}
					saved={saving.said}
					hasMap={engine.place === "floor"}
					spellsId={hasSpells(engine.progress.magic) ? SPELLS_ID : null}
					growthId={GROWTH_ID}
					optionsId={OPTIONS_ID}
					jobsId={JOBS_ID}
					journalId={JOURNAL_ID}
					cheatsId={settings.tricks === null ? null : CHEATS_ID}
					lettersId={engine.progress.economy.letters.length > 0 ? LETTERS_ID : null}
					unread={play.tidings.unread}
					leaveId={engine.place === "floor" ? LEAVE_ID : null}
				/>
				<Question
					id={LEAVE_ID}
					title={t("menu.leaveTitle")}
					note={t(playthrough.hasTrip ? "menu.leaveSaved" : "menu.leaveNote")}
					cancel={t("menu.resume")}
					confirm={t("menu.leave")}
					intent="leave"
				/>
			</>
		);
	};
}

/** The pause, which also opens by itself when the player goes to another window. */
export const PAUSE_SCREEN: Screen = {
	id: PAUSE_ID,
	View: PauseView,
	button: { keys: ["Escape", "KeyQ"], pad: PAD.options, touch: "pause" },
	isPause: true,
	opened: ({ saving }) => saving.forget(),
	intents: {
		save: ({ saving }) => void saving.ask(),
		pause: ({ screens }) => screens.pause(),
		leave: ({ entrance, screens }) => {
			screens.close(LEAVE_ID);
			screens.close(PAUSE_ID);
			entrance.leave();
		},
	},
};
