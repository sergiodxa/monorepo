/**
 * The notice board of the Guild, which opens when the character reads it and closes by stepping back.
 * Hiring somebody and letting them go are both asked about first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { placesOpen } from "~/app/services/game/companions/board";
import { OFFER_INTENT } from "~/app/services/play/focus";

import { CompanyMenu } from "../company-menu";
import { Question } from "../game-dialog";

/** The dialog of the board. */
const COMPANY_ID = "company-menu";

/** The question before a contract begins or ends. */
const SIGN_ID = "company-question";

/** Shows the board while the character reads it, with its question. */
export function CompanyView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { engine, hiring, t } = play;
		if (!engine.isAtBoard) return null;
		let { chosen, offers, question } = hiring;
		let { progress } = engine;
		return (
			<>
				<CompanyMenu
					id={id}
					t={t}
					says={hiring.says()}
					offers={offers}
					chosen={chosen}
					coins={progress.coins}
					places={{ count: progress.company.hired.length, most: placesOpen(progress) }}
				/>
				<Question
					id={SIGN_ID}
					title={question?.title ?? ""}
					note={question?.note ?? ""}
					cancel={question?.cancel ?? t("company.leave")}
					confirm={question?.confirm ?? t("company.leave")}
					intent="sign"
				/>
			</>
		);
	};
}

/** The notice board. */
export const COMPANY_SCREEN: Screen = {
	id: COMPANY_ID,
	View: CompanyView,
	isCalled: ({ engine }) => engine.isAtBoard,
	opened: ({ hiring }) => hiring.open(),
	left: ({ hiring }) => hiring.leave(),
	point: ({ hiring }, { value }) => {
		if (value.startsWith(OFFER_INTENT)) hiring.show(value.slice(OFFER_INTENT.length));
	},
	offer: async (play, id) => {
		let isAsked = play.hiring.press(id);
		await play.update();
		if (isAsked) play.screens.show(SIGN_ID);
	},
	intents: {
		sign: ({ hiring, screens }) => {
			screens.close(SIGN_ID);
			hiring.confirm();
		},
	},
};
