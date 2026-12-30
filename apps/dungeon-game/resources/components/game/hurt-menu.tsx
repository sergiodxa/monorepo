/**
 * An adventurer found hurt below: what they ask, what the Guild pays for bringing them home, and whether to go
 * together. The pointer opens on leaving them for later, so one press too many begins nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { GuildmateId } from "~/app/services/game/guildmates/cast";

import { wordsOfOther } from "~/app/services/play/others-words";
import { atMost } from "~/app/services/play/page";
import { faceOf } from "~/resources/art/faces";

import { FACE_ROOM, Speaking } from "./face";
import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

namespace HurtMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		who: GuildmateId;
		/** The coins for bringing them home from this floor. */
		pay: number;
		/** Whether nobody else is being walked already. */
		canCome: boolean;
	}
}

/** Shows who it is and what they ask. The page answers the `offer` intent, and any other choice leaves. */
export function HurtMenu(handle: Handle<HurtMenu.Props>) {
	return () => {
		let { canCome, id, pay, t, who } = handle.props;
		let name = t(`people.${who}.name`);
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-says ${id}-about`}>
				<Panel voice="person">
					<div mix={css({ inlineSize: atMost(236 + FACE_ROOM) })}>
						<Speaking face={faceOf(who)}>
							<Heading id={`${id}-title`}>{name}</Heading>
							<p id={`${id}-says`} mix={css({ margin: `${px(4)} 0 0` })}>
								{wordsOfOther(t, who, "ask")}
							</p>
						</Speaking>
						<div id={`${id}-about`} mix={css({ marginBlockEnd: px(6) })}>
							<p
								style={{ color: canCome ? INK.gold : "#ffa878" }}
								mix={css({ margin: `${px(4)} 0 0` })}
							>
								{canCome
									? t("guildmates.below.hurt.pays", { name, coins: pay })
									: t("guildmates.below.hurt.busy", { name })}
							</p>
						</div>
						<Menu>
							<Choice intent="back" autofocus>
								{t("guildmates.below.hurt.stay")}
							</Choice>
							{canCome ? <Choice intent="offer">{t("guildmates.below.hurt.take")}</Choice> : null}
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
