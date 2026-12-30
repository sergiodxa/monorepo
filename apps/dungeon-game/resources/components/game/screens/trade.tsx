/**
 * The counter of a keeper, which opens when the character uses it. A purchase that costs a lot, and
 * anything sold, is asked about first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Dye } from "~/app/services/game/look";
import type { TradeId } from "~/app/services/game/types";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { attending } from "~/app/services/play/keepers";
import { keeperName, standingText } from "~/app/services/play/trade-offers";
import { faceOf } from "~/resources/art/faces";

import { Question } from "../game-dialog";
import { TradeMenu } from "../trade-menu";

/** The dialog of the counter. */
const TRADE_ID = "trade-menu";

/** The question before a deal that costs a lot or takes something for good. */
const BUY_ID = "trade-question";

/** Shows the trade under way, while there is one, with its question. */
export function TradeView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { bargain, engine, t } = play;
		let { counters, question, trade } = bargain;
		let { priceRate, progress } = engine;
		/** The crystals on show at a counter that buys them: those at home, or those of the pouch. */
		function crystalsShown(building: TradeId): number | undefined {
			return bargain.pouch ?? (building === "guild" ? progress.crystals : undefined);
		}
		return (
			<>
				{trade === null ? null : (
					<TradeMenu
						id={id}
						t={t}
						keeper={keeperName(t, trade.building, priceRate)}
						voice={trade.building === "guild" ? "guild" : "person"}
						face={faceOf(attending(trade.building, engine.place))}
						says={trade.says()}
						standing={standingText(t, trade.building, progress)}
						coins={progress.coins}
						crystals={crystalsShown(trade.building)}
						sections={counters}
						section={trade.browsing.section}
						isInside={trade.browsing.isInside}
						marks={trade.browsing.marks}
						paint={
							trade.browsing.section === "paint"
								? { value: trade.color, pictures: trade.pictures }
								: undefined
						}
					/>
				)}
				<Question
					id={BUY_ID}
					title={question?.title ?? ""}
					note={question?.note ?? ""}
					cancel={question?.cancel ?? t("trade.cancel")}
					confirm={question?.confirm ?? t("trade.confirm")}
					intent="buy"
				/>
			</>
		);
	};
}

/** The counter. */
export const TRADE_SCREEN: Screen = {
	id: TRADE_ID,
	View: TradeView,
	isCalled: ({ engine }) => engine.trading !== null,
	opened: ({ bargain }) => bargain.open(),
	left: ({ bargain }) => bargain.leave(),
	offer: async (play, id) => {
		if (play.bargain.press(id) === "done") return;
		await play.update();
		play.screens.show(BUY_ID);
	},
	stepBack: ({ bargain }) => bargain.trade?.browsing.stepOut() ?? false,
	point: ({ bargain }, control) => bargain.trade?.browsing.follow(control),
	change: ({ bargain }, { name, value }) => {
		if (name === "paint") void bargain.tryColor(value as Dye);
	},
	intents: {
		[`${TRADE_ID}-part`]: ({ bargain }, { dataset }) =>
			void bargain.trade?.browsing.enter(dataset.part ?? ""),
		[`${TRADE_ID}-back`]: ({ bargain }) => bargain.trade?.browsing.stepOut(),
		[`${TRADE_ID}-sell`]: async (play) => {
			if (play.bargain.sellMarked() === "done") return;
			await play.update();
			play.screens.show(BUY_ID);
		},
		buy: ({ bargain, screens }) => {
			screens.close(BUY_ID);
			bargain.confirm();
		},
	},
};
