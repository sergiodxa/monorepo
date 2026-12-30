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
 * Answers the step in progress, with the skill picked when it is a choice. A yes is saved at once
 * anywhere the game can be kept, and the god answers in their own words.
 */
export function answerGod(play: Play, isYes: boolean, pick = 0): void {
	let { engine, notices, playthrough, settings } = play;
	let { prayer } = engine;
	if (prayer === null) return;
	engine.answerPrayer(isYes, pick);
	if (isYes) playthrough.save();
	if (prayer.step === "offer") {
		let { floor, god } = prayer;
		notices.say(
			() =>
				isYes
					? settings.t(`growth.mission.${god}.accepted`, { floor })
					: settings.t(`growth.mission.${god}.later`),
			"god",
		);
	}
	if (prayer.step === "choose" && isYes) {
		let { god } = prayer;
		let deed = prayer.choice.options[pick]?.deed;
		if (god !== null && deed !== undefined) {
			notices.say(
				() =>
					deed === "secret"
						? settings.t(`growth.deeds.secret.${god}`)
						: settings.t(`growth.deeds.${god}.${deed}`),
				"god",
			);
		}
	}
	void play.update();
}
