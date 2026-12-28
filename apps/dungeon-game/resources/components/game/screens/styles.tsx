/**
 * The choice of a way to fight, which opens by itself while a playthrough has no god, and the question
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

/** Shows the style in turn and its question, until the playthrough has a god. */
export function StylesView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let {
			engine,
			fighting: { god },
			playthrough: { artwork, pictures },
			t,
		} = play;
		if (engine.progress.god !== null) return null;
		return (
			<>
				<StyleMenu id={id} t={t} god={god} artwork={artwork} pictures={pictures} />
				<Question
					id={SURE_ID}
					title={t("fighting.sure", {
						style: t(`fighting.names.${god}`),
						god: t(`gods.${god}.name`),
					})}
					note={t("gods.forever")}
					cancel={t("fighting.keep")}
					confirm={t("fighting.confirm")}
					intent="style-take"
				/>
			</>
		);
	};
}

/** The choice of a way to fight. */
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
		"style-take": ({ fighting }) => fighting.take(),
	},
};
