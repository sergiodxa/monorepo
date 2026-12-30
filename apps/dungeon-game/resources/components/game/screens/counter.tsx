/**
 * The counter of the bank and the workshop, which opens when the character uses it. Whatever takes coins
 * or an item for good is asked about first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { visitOf } from "~/app/services/play/economy/place";
import { attending } from "~/app/services/play/keepers";
import { faceOf } from "~/resources/art/faces";

import { Question } from "../game-dialog";
import { TradeMenu } from "../trade-menu";

/** The dialog of the counter. */
const COUNTER_ID = "economy-counter";

/** The question before a deal. */
const DEAL_ID = "economy-question";

/** Shows the bank or the workshop while the character is there, with its question. */
export function CounterView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { engine, t, visit } = play;
		let { current, question } = visit;
		let { coins, economy } = engine.progress;
		return (
			<>
				{current === null ? null : (
					<TradeMenu
						id={id}
						t={t}
						keeper={visit.name}
						face={faceOf(attending(visit.keeper, engine.place))}
						says={current.says()}
						standing={t("economy.bank.saved", { coins: economy.savings })}
						coins={coins}
						sections={visit.desks}
						section={current.browsing.section}
						isInside={current.browsing.isInside}
						marks={current.browsing.marks}
						hasStep={current.step !== null}
					/>
				)}
				<Question
					id={DEAL_ID}
					title={question?.title ?? ""}
					note={question?.note ?? ""}
					cancel={question?.cancel ?? t("trade.cancel")}
					confirm={question?.confirm ?? t("trade.confirm")}
					intent="deal"
				/>
			</>
		);
	};
}

/** The bank and the workshop. */
export const COUNTER_SCREEN: Screen = {
	id: COUNTER_ID,
	View: CounterView,
	isCalled: ({ engine }) => visitOf(engine) !== null,
	opened: ({ visit }) => visit.open(),
	stepBack: ({ visit }) => visit.stepBack(),
	left: ({ visit }) => visit.leave(),
	point: ({ visit }, control) => visit.current?.browsing.follow(control),
	offer: async (play, id) => {
		if (play.visit.press(id) === "done") return;
		await play.update();
		play.screens.show(DEAL_ID);
	},
	intents: {
		[`${COUNTER_ID}-part`]: ({ visit }, { dataset }) =>
			void visit.current?.browsing.enter(dataset.part ?? ""),
		[`${COUNTER_ID}-back`]: ({ visit }) => void visit.stepBack(),
		[`${COUNTER_ID}-sell`]: async (play) => {
			if (play.visit.sellMarked() === "done") return;
			await play.update();
			play.screens.show(DEAL_ID);
		},
		deal: ({ screens, visit }) => {
			screens.close(DEAL_ID);
			visit.confirm();
		},
	},
};
