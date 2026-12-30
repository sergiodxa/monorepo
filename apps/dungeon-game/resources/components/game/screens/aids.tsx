/**
 * The aids, over the options of the title and of the pause: a change counts from the next step of the
 * game, in whatever playthrough is open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { aidsOf } from "~/app/services/play/options";

import { AidsMenu } from "../aids-menu";

/** The dialog of the aids. */
const AIDS_ID = "aids-menu";

/** Shows the aids in use. */
export function AidsView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { options } = play.settings;
		let { colors = "usual", words = "usual" } = options;
		return <AidsMenu id={id} t={play.t} aids={aidsOf(options)} words={words} colors={colors} />;
	};
}

/** The aids. */
export const AIDS_SCREEN: Screen = {
	id: AIDS_ID,
	View: AidsView,
	intents: { aids: ({ screens }) => void screens.open(AIDS_ID) },
};
