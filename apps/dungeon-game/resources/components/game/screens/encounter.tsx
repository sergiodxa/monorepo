/**
 * What the character stopped for in the dungeon: reading, a conversation, a trip, an offering or a
 * grave. The rules open it, and it stays while an answer leads to something else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { fundsOf } from "~/app/services/game/economy/state";
import { keepsakePay } from "~/app/services/game/neighborhood/keepsakes";
import { TRUTHS } from "~/app/services/game/world/types";
import { ENCOUNTER_ID, isChoice, visitText } from "~/app/services/play/encounters";
import { itemName } from "~/app/services/play/items";
import { traceText, wordsOfOther } from "~/app/services/play/others-words";
import { outfitOf } from "~/app/services/play/outfit";
import { metText } from "~/app/services/play/requests";
import { faceOf, ownFace, stillFaceOf } from "~/resources/art/faces";
import { NAMED } from "~/resources/art/strata/residents";

import { Conversation } from "../conversation";
import { HurtMenu } from "../hurt-menu";
import { KeepsakeMenu } from "../keepsake-menu";
import { KitchenMenu } from "../kitchen-menu";
import { LostMenu } from "../lost-menu";
import { OfferingMenu } from "../offering-menu";
import { Reader } from "../reader";
import { RequestMenu } from "../request-menu";
import { TripsMenu } from "../trips-menu";

/** Shows what the game is waiting for, while it waits. */
export function EncounterView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { encounters, engine, t } = play;
		let { current, isRefused, line } = encounters;
		if (current === null) return null;
		let close = t("world.reading.close");
		switch (current.kind) {
			case "fragment": {
				let { fragment } = current;
				let teller = NAMED[fragment];
				return (
					<Reader
						id={id}
						voice={teller === undefined ? "game" : "person"}
						face={teller === undefined ? null : faceOf(teller)}
						from={t(`story.fragments.${fragment}.from`)}
						close={close}
					>
						{t(`story.fragments.${fragment}.text`)}
					</Reader>
				);
			}
			case "truth": {
				let { truth } = current;
				let number = TRUTHS.indexOf(truth) + 1;
				return (
					<Reader
						id={id}
						voice="guild"
						face={faceOf("keeper-guild")}
						from={t("story.telling.title", { number, all: TRUTHS.length })}
						note={t("story.telling.note")}
						close={close}
					>
						{t(`story.truths.${truth}`)}
					</Reader>
				);
			}
			case "visit":
				return (
					<Reader id={id} voice="person" face={faceOf("noa")} from={t("story.name")} close={close}>
						{visitText(t, current.line)}
					</Reader>
				);
			case "door":
				return (
					<Reader id={id} voice="game" from={t("world.reading.door")} close={close}>
						{t("story.notices.doorShut")}
					</Reader>
				);
			case "grave": {
				let { day, item } = current;
				let found =
					item === null
						? undefined
						: t("story.hardcore.graveItem", { item: itemName(t, item).toLocaleLowerCase() });
				return (
					<Reader id={id} voice="game" from={t("world.reading.grave")} note={found} close={close}>
						{t("story.hardcore.grave", { day })}
					</Reader>
				);
			}
			case "scene":
				return (
					<Conversation
						id={id}
						t={t}
						scene={current.scene}
						line={line}
						isChoice={isChoice(current)}
						own={ownFace(play.playthrough.look, outfitOf(engine.progress.gear))}
					/>
				);
			case "trips":
				return (
					<TripsMenu
						id={id}
						t={t}
						trips={current.trips}
						funds={fundsOf(engine.progress)}
						isRefused={isRefused}
					/>
				);
			case "lost":
				return (
					<LostMenu
						id={id}
						t={t}
						who={current.who}
						floor={engine.floor}
						hasPotion={current.hasPotion}
					/>
				);
			case "thanks":
			case "remains": {
				let { kind, who } = current;
				let name = t(`people.${who}.name`);
				return (
					<Reader
						id={id}
						voice="person"
						face={kind === "remains" ? stillFaceOf(who) : faceOf(who)}
						from={name}
						note={t(`guildmates.lost.notes.${kind}`, { name })}
						close={close}
					>
						{t(`guildmates.lost.${kind}.${who}`)}
					</Reader>
				);
			}
			case "trace": {
				let { from, note, text } = traceText(t, current);
				return (
					<Reader
						id={id}
						voice={current.trace === "note" ? "person" : "game"}
						from={from}
						close={close}
						{...(note === undefined ? {} : { note })}
					>
						{text}
					</Reader>
				);
			}
			case "hurt": {
				let { canCome, pay, who } = current;
				return <HurtMenu id={id} t={t} who={who} pay={pay} canCome={canCome} />;
			}
			case "home": {
				let { pay, who } = current;
				return (
					<Reader
						id={id}
						voice="person"
						face={faceOf(who)}
						from={t(`people.${who}.name`)}
						note={t("guildmates.below.paid", { coins: pay })}
						close={close}
					>
						{wordsOfOther(t, who, "home")}
					</Reader>
				);
			}
			case "request": {
				let { guest, isFull, isTaken, request } = current;
				return (
					<RequestMenu
						id={id}
						t={t}
						request={request}
						progress={engine.progress}
						isTaken={isTaken}
						isFull={isFull}
						guest={guest}
					/>
				);
			}
			case "keepsake":
				return <KeepsakeMenu id={id} t={t} set={current.set} pay={keepsakePay(engine.progress)} />;
			case "kitchen":
				return (
					<KitchenMenu
						id={id}
						t={t}
						dish={current.dish}
						price={current.price}
						refusal={current.refusal}
					/>
				);
			case "met": {
				let { request } = current;
				let { from, goal, pay } = request;
				if (goal.kind === "escort") {
					let name = t(`people.${from}.name`);
					return (
						<Reader
							id={id}
							voice="person"
							face={faceOf(from)}
							from={name}
							note={t("requests.notices.paid", { from: name, pay })}
							close={t("requests.met.close")}
						>
							{metText(t, request)}
						</Reader>
					);
				}
				if (goal.kind !== "meet" && goal.kind !== "deliver") return null;
				return (
					<Reader
						id={id}
						voice="person"
						face={faceOf(goal.who)}
						from={t(`requests.strangers.${goal.who}`)}
						note={t("requests.met.note", { from: t(`people.${from}.name`) })}
						close={t("requests.met.close")}
					>
						{metText(t, request)}
					</Reader>
				);
			}
			case "offering":
				return (
					<OfferingMenu
						id={id}
						t={t}
						god={current.god}
						price={current.price}
						isAffordable={current.isAffordable}
					/>
				);
		}
	};
}

/** Whatever stops the character in the dungeon. Leaving it is an answer too. */
export const ENCOUNTER_SCREEN: Screen = {
	id: ENCOUNTER_ID,
	View: EncounterView,
	isCalled: ({ encounters }) => encounters.current !== null,
	opened: ({ encounters }) => encounters.open(),
	left: ({ encounters }) => encounters.answer("close"),
	offer: ({ encounters }, id) => encounters.answer({ to: Number(id) }),
	intents: {
		"next-line": ({ encounters }) => encounters.next(),
		"walk-away": ({ encounters }) => encounters.answer("close"),
		fight: ({ encounters }) => encounters.answer("accept"),
		offer: ({ encounters }) => encounters.answer("accept"),
		pray: ({ encounters }) => encounters.answer("pray"),
		together: ({ encounters }) => encounters.answer("together"),
	},
};
