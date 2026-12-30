/**
 * An adventurer of the Guild found hurt below: what they say, and whether to give them a potion of the
 * belt. The pointer opens on the answer that keeps it, so one press too many gives nothing away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { CandidateId } from "~/app/services/game/guildmates/stories";

import { atMost } from "~/app/services/play/page";
import { faceOf } from "~/resources/art/faces";

import { FACE_ROOM, Speaking } from "./face";
import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

namespace LostMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		who: CandidateId;
		floor: number;
		/** Whether the belt has a potion. */
		hasPotion: boolean;
	}
}

/** Shows who it is and what they need. The page answers the `offer` intent, and any other choice leaves. */
export function LostMenu(handle: Handle<LostMenu.Props>) {
	return () => {
		let { floor, hasPotion, id, t, who } = handle.props;
		let name = t(`people.${who}.name`);
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel voice="person">
					<div mix={css({ inlineSize: atMost(236 + FACE_ROOM) })}>
						<Speaking face={faceOf(who)}>
							<Heading id={`${id}-title`}>{name}</Heading>
							<div id={`${id}-about`} mix={css({ marginBlock: `${px(4)} ${px(6)}` })}>
								<p mix={css({ margin: "0" })}>{t(`guildmates.lost.found.${who}`, { floor })}</p>
								<p
									style={{ color: hasPotion ? INK.gold : "#ffa878" }}
									mix={css({ margin: `${px(4)} 0 0` })}
								>
									{t(hasPotion ? "guildmates.lost.needs" : "guildmates.lost.lacks", { name })}
								</p>
							</div>
						</Speaking>
						<Menu>
							<Choice intent="back" autofocus>
								{t("guildmates.lost.leave")}
							</Choice>
							{hasPotion ? <Choice intent="offer">{t("guildmates.lost.give")}</Choice> : null}
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
