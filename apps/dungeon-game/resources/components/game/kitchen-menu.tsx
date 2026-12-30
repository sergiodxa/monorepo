/**
 * The counter of the kitchen: the dish of the day in the words of the cook, what it does and costs, and whether
 * to eat it. The pointer opens on the choice that spends nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { DishId, NoDish } from "~/app/services/game/neighborhood/places";

import { atMost } from "~/app/services/play/page";
import { faceOf } from "~/resources/art/faces";

import { FACE_ROOM, Speaking } from "./face";
import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

namespace KitchenMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		dish: DishId;
		price: number;
		/** Why there is none for the character now, if anything. */
		refusal: NoDish | null;
	}
}

/** Shows the dish. The page answers the `offer` intent, and any other choice leaves without eating. */
export function KitchenMenu(handle: Handle<KitchenMenu.Props>) {
	return () => {
		let { dish, id, price, refusal, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-says ${id}-about`}>
				<Panel voice="person">
					<div mix={css({ inlineSize: atMost(236 + FACE_ROOM) })}>
						<Speaking face={faceOf("teo")}>
							<Heading id={`${id}-title`}>{t("neighborhood.places.kitchen.owner")}</Heading>
							<div id={`${id}-says`} mix={css({ marginBlockStart: px(4) })}>
								<p mix={css({ margin: "0", color: INK.gold })}>
									{t(`neighborhood.places.kitchen.dishes.${dish}.name`)}
								</p>
								<p mix={css({ margin: `${px(2)} 0 0` })}>
									{t(`neighborhood.places.kitchen.dishes.${dish}.says`)}
								</p>
							</div>
						</Speaking>
						<div id={`${id}-about`} mix={css({ marginBlockEnd: px(6) })}>
							<p mix={css({ margin: `${px(5)} 0 0`, color: INK.quiet })}>
								{refusal === null
									? t("neighborhood.places.kitchen.note")
									: t(`neighborhood.places.kitchen.refusals.${refusal}`, { price })}
							</p>
						</div>
						<Menu>
							<Choice intent="back" autofocus>
								{t("neighborhood.places.kitchen.leave")}
							</Choice>
							{refusal === null ? (
								<Choice intent="offer">{t("neighborhood.places.kitchen.eat", { price })}</Choice>
							) : null}
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
