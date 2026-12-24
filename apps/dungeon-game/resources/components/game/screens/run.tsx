/**
 * The two ends of a playthrough: choosing how it is lived, once the character is made, and the last
 * screen of one with only one life.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Play } from "~/app/services/play/play";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { RUN_ID } from "~/app/services/play/run";

import { Question } from "../game-dialog";
import { RunOver } from "../run-over";
import { RunSetup } from "../run-setup";

import { CREATION_ID } from "./creation";

/** The question before a playthrough with only one life. */
const ASK_ID = "one-life";

/** The dialog of the end. */
const OVER_ID = "run-over";

/** The seconds the character lies where they fell before the end is told. */
const SILENCE = 1.6;

/** Shows the choices of a new playthrough, while there is one to start. */
export function RunView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { run, t } = play;
		if (run.choice === null) return null;
		return (
			<>
				<RunSetup id={id} t={t} choice={run.choice} last={run.last} isAsked={run.isAsked} />
				<Question
					id={ASK_ID}
					title={t("story.hardcore.ask")}
					note={t("story.hardcore.hardcoreNote")}
					cancel={t("title.cancel")}
					confirm={t("world.run.confirm")}
					intent="begin-one-life"
				/>
			</>
		);
	};
}

/** Leaves every screen of the start for the game. */
function begin({ entrance, screens }: Play): void {
	screens.close(RUN_ID);
	screens.close(CREATION_ID);
	void entrance.begin();
}

/** How a new playthrough is lived. Going back from it leads to the character, as they were. */
export const RUN_SCREEN: Screen = {
	id: RUN_ID,
	View: RunView,
	left: ({ run }) => run.forget(),
	change: ({ run }, { checked, name, type, value }) =>
		run.change(name, type === "checkbox" ? String(checked) : value),
	intents: {
		"begin-run": (play) => {
			if (!play.run.check()) return;
			if (play.run.choice?.isHardcore === true) play.screens.show(ASK_ID);
			else begin(play);
		},
		"begin-one-life": (play) => {
			play.screens.close(ASK_ID);
			begin(play);
		},
	},
};

/** Shows how the only life ended, while there is an end to tell. */
export function OverView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { ending } = play.run;
		return ending === null ? null : <RunOver id={id} t={play.t} ending={ending} />;
	};
}

/** The end of an only life, which leads to the title or straight to another character. */
export const OVER_SCREEN: Screen = {
	id: OVER_ID,
	View: OverView,
	isCalled: ({ engine: { hero }, run }) =>
		run.ending !== null && hero.action.kind === "fallen" && hero.action.time > SILENCE,
	left: ({ entrance, run }) => {
		run.close();
		entrance.leave();
	},
	intents: {
		again: async ({ entrance, run, screens }) => {
			screens.close(OVER_ID);
			run.close();
			await entrance.showTitle();
			if (await entrance.prepare()) await screens.open(CREATION_ID);
		},
	},
};
