/**
 * The shrine of a god on the way down: what an offering brings and what it costs. The pointer opens on
 * the answer that keeps the coins.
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
		/** Whether it is the god the character worships. */
		isOwn: boolean;
	}
}

/** Shows the offering. The page answers the `offer` intent, and any other choice keeps the coins. */
export function OfferingMenu(handle: Handle<OfferingMenu.Props>) {
	return () => {
		let { god, id, isAffordable, isOwn, price, t } = handle.props;
		let name = t(`gods.${god}.name`);
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel>
					<div mix={css({ display: "flex", gap: px(8), inlineSize: atMost(250) })}>
						<GodPortrait god={god} isBright={isOwn} />
						<div mix={css({ flex: "1", minInlineSize: "0" })}>
							<Heading id={`${id}-title`}>{name}</Heading>
							<div id={`${id}-about`} mix={css({ marginBlock: `${px(2)} ${px(6)}` })}>
								<p mix={css({ margin: "0" })}>{t("world.offering.note", { god: name })}</p>
								<p mix={css({ margin: `${px(4)} 0 0`, color: INK.gold })}>
									{t(`gods.${god}.blessing`)}
								</p>
								{isOwn ? (
									<p mix={css({ margin: `${px(4)} 0 0`, color: INK.rise })}>
										{t("world.offering.own")}
									</p>
								) : null}
								{isAffordable ? null : (
									<p mix={css({ margin: `${px(4)} 0 0`, color: "#ffa878" })}>
										{t("world.offering.refused", { price })}
									</p>
								)}
							</div>
							<Menu>
								<Choice intent="back" autofocus>
									{t("world.offering.leave")}
								</Choice>
								{isAffordable ? (
									<Choice intent="offer">{t("world.offering.price", { price })}</Choice>
								) : null}
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
