/**
 * The choice of a god, which opens by itself while a playthrough has no god, and the question
 * that comes before it is final.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { SURE_ID } from "~/app/services/play/fighting-choice";
import { STYLES_ID } from "~/app/services/play/screen";

import { Question } from "../game-dialog";
import { StyleMenu } from "../style-menu";

/** Shows the god in turn and its question, until the playthrough has a god. */
export function StylesView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let {
			engine,
			entrance: { isQuick },
			fighting: { god, pictures },
			playthrough: { artwork },
			t,
		} = play;
		if (engine.progress.god !== null) return null;
		return (
			<>
				<StyleMenu
					id={id}
					t={t}
					god={god}
					artwork={artwork}
					pictures={pictures}
					hasChance={isQuick}
				/>
				<Question
					id={SURE_ID}
					title={t("fighting.sure", { god: t(`gods.${god}.name`) })}
					cancel={t("fighting.keep")}
					confirm={t("fighting.confirm")}
					intent="style-take"
				/>
			</>
		);
	};
}

/** The choice of a god. */
export const STYLES_SCREEN: Screen = {
	id: STYLES_ID,
	View: StylesView,
	isCalled: ({ engine }) => engine.progress.god === null,
	opened: ({ fighting }) => fighting.start(),
	left: ({ fighting }) => fighting.leave(),
	intents: {
		"style-last": ({ fighting }) => fighting.move(-1),
		"style-next": ({ fighting }) => fighting.move(1),
		"style-ask": ({ fighting }) => fighting.ask(),
		"style-chance": ({ fighting }) => fighting.draw(),
		"style-take": ({ fighting }) => fighting.take(),
	},
};
