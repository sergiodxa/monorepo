/**
 * What the page does with a prayer: takes each answer to the rules, keeps the playthrough after a yes,
 * and says what the god answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Prayer } from "~/app/services/game/growth/prayer";

import type { Play } from "./play";

/** The prayer in progress, while it is at one of its steps. */
export function prayerAt<Step extends Prayer["step"]>(
	{ engine: { prayer } }: Play,
	step: Step,
): Extract<Prayer, { step: Step }> | null {
	return prayer?.step === step ? (prayer as Extract<Prayer, { step: Step }>) : null;
}

/**
 * Answers the step in progress. A yes is saved at once, since a new level brings its skill only one
 * time, and the mission is answered in the words of the god.
 */
export function answerGod(play: Play, isYes: boolean): void {
	let { engine, notices, playthrough, settings } = play;
	let { prayer } = engine;
	if (prayer === null) return;
	engine.answerPrayer(isYes);
	if (isYes) playthrough.save();
	if (prayer.step === "offer") {
		let { floor, god } = prayer;
		notices.say(() =>
			isYes
				? settings.t(`growth.mission.${god}.accepted`, { floor })
				: settings.t(`growth.mission.${god}.later`),
		);
	}
	void play.update();
}
