/**
 * What somebody of the town collects: their words, what there is to do and what it pays, and the answer. The
 * pointer opens on the one that changes nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { KeepsakeId } from "~/app/services/game/neighborhood/state";

import { COLLECTORS } from "~/app/services/game/neighborhood/keepsakes";
import { collectorName } from "~/app/services/play/neighborhood";
import { atMost } from "~/app/services/play/page";
import { faceOf } from "~/resources/art/faces";

import { FACE_ROOM, Speaking } from "./face";
import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

namespace KeepsakeMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		set: KeepsakeId;
		/** What the whole set pays, in coins. */
		pay: number;
	}
}

/** Shows what they ask for. The page answers the `offer` intent, and any other choice is a no. */
export function KeepsakeMenu(handle: Handle<KeepsakeMenu.Props>) {
	return () => {
		let { id, pay, set, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-says ${id}-about`}>
				<Panel voice="person">
					<div mix={css({ inlineSize: atMost(236 + FACE_ROOM) })}>
						<Speaking face={faceOf(COLLECTORS[set])}>
							<Heading id={`${id}-title`}>{collectorName(t, set)}</Heading>
							<p id={`${id}-says`} mix={css({ margin: `${px(4)} 0 0` })}>
								{t(`neighborhood.keepsakes.${set}.ask`)}
							</p>
						</Speaking>
						<div id={`${id}-about`} mix={css({ marginBlockEnd: px(6) })}>
							<p mix={css({ margin: `${px(5)} 0 0`, color: INK.gold })}>
								{t("neighborhood.keepsakes.menu.note")}
							</p>
							<p mix={css({ margin: "0", color: INK.quiet })}>{t("requests.pay", { pay })}</p>
						</div>
						<Menu>
							<Choice intent="back" autofocus>
								{t("neighborhood.keepsakes.menu.decline")}
							</Choice>
							<Choice intent="offer">{t("neighborhood.keepsakes.menu.accept")}</Choice>
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
