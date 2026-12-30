/**
 * The words over the game while it is played: what somebody says, what just happened, what the button
 * does next to something, and the control being taught.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Gear, Speech } from "~/app/services/game/types";
import type { Device } from "~/app/services/play/input";
import type { Lesson } from "~/app/services/play/lessons";
import type { Play } from "~/app/services/play/play";

import { weaponIn } from "~/app/services/game/gear";
import { guardHand } from "~/app/services/game/weapons/hands";
import { prayingText } from "~/app/services/play/growth-words";
import { THUMBS } from "~/app/services/play/hud-layout";
import { allyTaught, spellTaught } from "~/app/services/play/lessons";
import { spellName } from "~/app/services/play/magic-texts";
import { sayingText } from "~/app/services/play/neighborhood";
import { laterText } from "~/app/services/play/others-words";
import { SAFE } from "~/app/services/play/page";
import { requestText } from "~/app/services/play/requests";
import { storyText, wordText } from "~/app/services/play/story-words";
import { legendOf } from "~/app/services/play/world-words";

import type { Action } from "./hint";

import { HAND_ACTIONS, Hint, SPELL_ACTIONS } from "./hint";
import { Notice } from "./notice";
import { px } from "./pixel-icon";
import { SpeechWindow } from "./speech";
import { Strip } from "./strip";

/** The control each lesson shows the button of. */
const LESSON_ACTIONS = {
	walk: "move",
	item: "item",
	swap: "swap",
	pick: "dodge",
	dodge: "dodge",
	aim: "aim",
	read: "pause",
} as const satisfies Record<
	Exclude<Lesson, "cast" | "chant" | "send" | "hold" | "attack" | "block">,
	Action
>;

/** The control a lesson shows, which for a weapon and for a guard is the hand that has it now. */
function actionOf(lesson: Exclude<Lesson, "cast" | "chant" | "send" | "hold">, gear: Gear): Action {
	if (lesson === "block") return HAND_ACTIONS[guardHand(gear) ?? "left"];
	if (lesson !== "attack") return LESSON_ACTIONS[lesson];
	let isOnlyLeft = weaponIn(gear, "right") === null && weaponIn(gear, "left") !== null;
	return HAND_ACTIONS[isOnlyLeft ? "left" : "right"];
}

namespace LessonHint {
	export interface Props {
		play: Play;
		lesson: Lesson;
		device: Device;
	}
}

/** What a lesson says, beside its button. The ones of magic teach with a spell the character knows. */
function LessonHint(handle: Handle<LessonHint.Props>) {
	return () => {
		let { device, lesson, play } = handle.props;
		let { engine, t } = play;
		if (lesson === "cast" || lesson === "chant") {
			let taught = spellTaught(engine.magic, lesson);
			if (taught === null) return null;
			let { slot, spell } = taught;
			return (
				<Hint action={SPELL_ACTIONS[slot]!} device={device} stick="" spell={spell}>
					{t(`magic.lessons.${lesson}`, { spell: spellName(t, spell) })}
				</Hint>
			);
		}
		if (lesson === "send") {
			let taught = allyTaught(engine);
			if (taught === null) return null;
			let { ally, slot, spell } = taught;
			return (
				<Hint action={SPELL_ACTIONS[slot]!} device={device} stick="" spell={spell}>
					{t(`magic.lessons.send.${ally}`)}
				</Hint>
			);
		}
		if (lesson === "hold") {
			let slot = engine.magic.progress.slots.findIndex((known) => known !== null);
			let spell = engine.magic.progress.slots[slot]?.spell;
			return (
				<Hint action={SPELL_ACTIONS[slot] ?? "attack"} device={device} stick="" spell={spell}>
					{t(device === "touch" ? "magic.lessons.drag" : "magic.lessons.hold")}
				</Hint>
			);
		}
		let stick = t(lesson === "aim" ? "magic.controls.stick" : "controls.stick");
		return (
			<Hint action={actionOf(lesson, engine.progress.gear)} device={device} stick={stick}>
				{lesson === "aim" || lesson === "read"
					? t(`magic.lessons.${lesson}`)
					: t(`lessons.${lesson}`)}
			</Hint>
		);
	};
}

namespace Captions {
	export interface Props {
		play: Play;
	}
}

/** What somebody says instead of their own line: a legend, their story, news of a floor, or what they pray for. */
function newsOf({ engine, t, tidings }: Play, speech: Speech): string | null {
	let news =
		legendOf(t, speech) ??
		wordText(t, engine, speech) ??
		laterText(t, speech) ??
		requestText(t, speech) ??
		sayingText(t, speech) ??
		storyText(t, speech) ??
		tidings.lineFor(speech);
	return news ?? (engine.building === "church" ? prayingText(t, speech) : null);
}

/** Shows the words of this moment, at the bottom of the game. */
export function Captions(handle: Handle<Captions.Props>) {
	return () => {
		let { engine, notices, overlay, status, t } = handle.props.play;
		let { corner, covered, device, foot, lesson, panel, prompt, raised, speech, use, wear } =
			overlay.shown;
		let { current: notice } = notices;
		let stick = t("controls.stick");
		let isPlaying = status === "playing";
		let isBelow = isPlaying && engine.place === "floor";
		let isAnswered = notice !== null && !isBelow;
		return (
			<footer
				style={{ insetBlockEnd: `calc(${panel + foot}px + ${SAFE.bottom} + ${px(2)})` }}
				mix={css({ position: "absolute", insetInline: "0", pointerEvents: "none" })}
			>
				<SpeechWindow
					t={t}
					speech={speech}
					news={speech === null ? null : newsOf(handle.props.play, speech)}
					raised={raised}
					device={device}
				/>
				<div role="status">
					{notice === null || isBelow || speech !== null || !isPlaying ? null : (
						<Notice voice={notice.voice} margin={covered ? Math.max(THUMBS.left, THUMBS.right) : 0}>
							{notice.text()}
						</Notice>
					)}
				</div>
				{prompt === null || speech !== null || !isPlaying || isAnswered ? null : (
					<Notice>
						<Hint action="dodge" device={device} stick={stick} use={use}>
							{prompt}
						</Hint>
					</Notice>
				)}
				{wear === null || speech !== null || !isPlaying ? null : (
					<Notice>
						<Hint action="swap" device={device} stick={stick}>
							{wear}
						</Hint>
					</Notice>
				)}
				<div
					role="status"
					style={{
						marginInline: covered
							? `calc(${THUMBS.left}px + ${SAFE.left}) calc(${THUMBS.right}px + ${SAFE.right})`
							: "0",
					}}
				>
					{notice === null || !isBelow ? null : (
						<Strip loud corner={corner} onNode={(node) => (overlay.strip = node)}>
							{notice.text()}
						</Strip>
					)}
					{lesson === null || notice !== null ? null : (
						<Strip corner={corner} onNode={(node) => (overlay.strip = node)}>
							<LessonHint play={handle.props.play} lesson={lesson} device={device} />
						</Strip>
					)}
				</div>
			</footer>
		);
	};
}
