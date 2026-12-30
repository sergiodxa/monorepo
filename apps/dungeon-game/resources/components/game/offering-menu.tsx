/**
 * The statue in the square of a city: praying to the god of the character, or an offering, with what it
 * brings and what it costs. The pointer opens on the prayer, which is free.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { GodId } from "~/app/services/game/types";

import { atMost } from "~/app/services/play/page";

import { GameDialog } from "./game-dialog";
import { GodPortrait } from "./god-portrait";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

namespace OfferingMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		god: GodId;
		price: number;
		isAffordable: boolean;
	}
}

/** Shows the statue. The page answers the `pray` and `offer` intents, and any other choice keeps the coins. */
export function OfferingMenu(handle: Handle<OfferingMenu.Props>) {
	return () => {
		let { god, id, isAffordable, price, t } = handle.props;
		let name = t(`gods.${god}.name`);
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel voice="god">
					<div mix={css({ display: "flex", gap: px(8), inlineSize: atMost(250) })}>
						<GodPortrait god={god} isBright />
						<div mix={css({ flex: "1", minInlineSize: "0" })}>
							<Heading id={`${id}-title`}>{name}</Heading>
							<div id={`${id}-about`} mix={css({ marginBlock: `${px(2)} ${px(6)}` })}>
								<p mix={css({ margin: "0" })}>{t("world.offering.note", { god: name })}</p>
								<p mix={css({ margin: `${px(4)} 0 0`, color: INK.gold })}>
									{t(`gods.${god}.blessing`)}
								</p>
								{isAffordable ? null : (
									<p mix={css({ margin: `${px(4)} 0 0`, color: "#ffa878" })}>
										{t("world.offering.refused", { price })}
									</p>
								)}
							</div>
							<Menu>
								<Choice intent="pray" autofocus>
									{t("world.offering.pray")}
								</Choice>
								{isAffordable ? (
									<Choice intent="offer">{t("world.offering.price", { price })}</Choice>
								) : null}
								<Choice intent="back">{t("world.offering.leave")}</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
