/**
 * The options, over the title or over the pause, with the steps to install the game on a phone. The
 * music sounds at its real level in it, so the player sets it by ear.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { fullScreenWay, isFullScreen } from "~/app/services/play/full-screen";
import { wantsVibration } from "~/app/services/play/options";

import { InstallGuide } from "../install-guide";
import { OptionsMenu } from "../options-menu";

/** The dialog of the options, which the title and the pause open. */
export const OPTIONS_ID = "options-menu";

/** The steps to install the game. */
const INSTALL_ID = "install-guide";

/** Shows the options in use, with the steps to install the game. */
export function OptionsView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { entrance, isRefused, overlay, renderer, settings, t } = play;
		return (
			<>
				<OptionsMenu
					id={id}
					t={t}
					device={overlay.shown.device}
					options={settings.options}
					language={settings.language}
					vibration={overlay.shown.shakes ? wantsVibration(settings.options) : null}
					fullScreenWay={renderer === null ? null : fullScreenWay()}
					isFullScreen={renderer !== null && isFullScreen()}
					isRefused={isRefused}
					hasFiles={entrance.isOutside}
					installId={INSTALL_ID}
				/>
				<InstallGuide id={INSTALL_ID} t={t} />
			</>
		);
	};
}

/** The options. */
export const OPTIONS_SCREEN: Screen = {
	id: OPTIONS_ID,
	View: OptionsView,
	isLoud: true,
	intents: {
		"full-screen": (play, button) => {
			button.focus({ preventScroll: true });
			void play.changeFullScreen();
		},
	},
};
