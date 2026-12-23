/**
 * How to add the game to the home screen, for a phone whose browser never hides its bars. It also
 * says that the game kept in the browser stays there, since the phone keeps the app's apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import { atMost } from "~/app/services/play/page";

import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** The steps, in order. */
const STEPS = ["share", "add", "open"] as const;

namespace InstallGuide {
	export interface Props {
		id: string;
		t: I18n["t"];
	}
}

/** Shows the steps, and what happens with the game that is being played. */
export function InstallGuide(handle: Handle<InstallGuide.Props>) {
	return () => {
		let { id, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-note`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(250) })}>
						<Heading id={`${id}-title`}>{t("install.title")}</Heading>
						<ol
							mix={css({
								display: "grid",
								gap: px(3),
								margin: `${px(5)} 0`,
								padding: "0",
								listStyle: "none",
							})}
						>
							{STEPS.map((step, index) => (
								<li key={step} mix={css({ display: "flex", gap: px(5) })}>
									<span mix={css({ color: INK.gold })}>{index + 1}</span>
									<span>{t(`install.${step}`)}</span>
								</li>
							))}
						</ol>
						<p id={`${id}-note`} mix={css({ margin: `0 0 ${px(6)}`, color: INK.quiet })}>
							{t("install.note")}
						</p>
						<Menu>
							<Choice closes={id} autofocus>
								{t("options.back")}
							</Choice>
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
