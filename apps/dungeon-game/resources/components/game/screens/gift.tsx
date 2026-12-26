/**
 * The gift of the god just chosen: each piece with the hand it is already in, the spells of the ones
 * who teach them, and where they send a character who has yet to register.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Gift, GivenPiece } from "~/app/services/game/beginning";
import type { Screen, ScreenProps } from "~/app/services/play/screen";

import { isTwoHanded } from "~/app/services/game/items";
import { iconFor, itemName } from "~/app/services/play/items";
import { spellName } from "~/app/services/play/magic-texts";
import { atMost, SIDEWAYS } from "~/app/services/play/page";
import { SPELL_ICONS } from "~/resources/art/spells/looks/index";

import { GameDialog } from "../game-dialog";
import { Given, GIVEN_STEP } from "../given";
import { GodPortrait } from "../god-portrait";
import { LateChoice } from "../late-choice";
import { Heading, INK, Panel } from "../panel";
import { px } from "../pixel-icon";

/** The dialog of the gift. */
const GIFT_ID = "gift-window";

/** Where a piece is now. The pieces come from the right hand to the left. */
function placeText(t: I18n["t"], { item, place }: GivenPiece, index: number): string {
	if (place !== "worn") return t(`beginning.gift.${place}`);
	if (isTwoHanded(item)) return t("beginning.gift.both");
	return t(index === 0 ? "beginning.gift.right" : "beginning.gift.left");
}

namespace GiftWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		gift: Gift;
	}
}

/** Shows the gift, in the words of the god. */
export function GiftWindow(handle: Handle<GiftWindow.Props>) {
	return () => {
		let { gift, id, t } = handle.props;
		let { god, isSent, pieces, spells } = gift;
		let count = pieces.length + spells.length;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel>
					<div
						mix={css({
							display: "flex",
							gap: px(9),
							inlineSize: atMost(268),
							[SIDEWAYS]: { inlineSize: atMost(360) },
						})}
					>
						<GodPortrait god={god} isBright />
						<div mix={css({ flex: "1", minInlineSize: "0" })}>
							<Heading id={`${id}-title`}>
								{t("beginning.gift.title", { god: t(`gods.${god}.name`) })}
							</Heading>
							<div id={`${id}-about`}>
								<p mix={css({ margin: `${px(4)} 0 0` })}>{t(`beginning.gods.${god}.gives`)}</p>
								<ul
									mix={css({
										display: "grid",
										gap: px(5),
										margin: `${px(6)} 0`,
										padding: "0",
										listStyle: "none",
										[SIDEWAYS]: {
											gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
											marginBlock: px(4),
										},
									})}
								>
									{pieces.map((piece, index) => (
										<Given
											key={piece.item.id}
											icon={iconFor(piece.item)}
											name={itemName(t, piece.item)}
											order={index}
										>
											{placeText(t, piece, index)}
										</Given>
									))}
									{spells.map((spell, index) => (
										<Given
											key={spell}
											icon={SPELL_ICONS[spell]}
											name={spellName(t, spell)}
											order={pieces.length + index}
										>
											{t("beginning.gift.spell")}
										</Given>
									))}
								</ul>
								{isSent ? (
									<p mix={css({ margin: `0 0 ${px(5)}`, color: INK.gold })}>
										{t(`beginning.gods.${god}.sends`)}
									</p>
								) : null}
							</div>
							<LateChoice wait={(count + 1) * GIVEN_STEP}>
								{t(isSent ? "beginning.gift.go" : "beginning.gift.thanks")}
							</LateChoice>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Shows the gift just given, until the character takes their leave of the god. */
export function GiftView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		let { gift } = play.engine;
		return gift === null ? null : <GiftWindow id={id} t={play.t} gift={gift} />;
	};
}

/** The gift of the god. */
export const GIFT_SCREEN: Screen = {
	id: GIFT_ID,
	View: GiftView,
	isCalled: ({ engine }) => engine.gift !== null,
	left: (play) => {
		play.engine.closeGift();
		void play.update();
	},
};
