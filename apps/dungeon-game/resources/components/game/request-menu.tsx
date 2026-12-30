/**
 * What somebody of the town asks for: their words, what there is to do, what it pays, and the answer. The
 * pointer opens on the one that changes nothing, so one press too many never takes or drops a request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Request } from "~/app/services/game/requests/state";
import type { GuestNews } from "~/app/services/game/requests/talking";
import type { Progress } from "~/app/services/game/types";

import { REQUESTS } from "~/app/services/game/requests/balance";
import { atMost } from "~/app/services/play/page";
import { answerText, askText, goalText, headwayText } from "~/app/services/play/requests";
import { faceOf } from "~/resources/art/faces";

import { FACE_ROOM, Speaking } from "./face";
import { FoeImage } from "./foe-image";
import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

namespace RequestMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		request: Request;
		progress: Progress;
		/** Whether the character already said yes. */
		isTaken: boolean;
		/** Whether the character has as many as they can see to. */
		isFull: boolean;
		/** Whether whoever asks goes along, or null when the character goes without them. */
		guest: GuestNews | null;
	}
}

/** Shows the request. The page answers the `offer` intent, and any other choice leaves it as it is. */
export function RequestMenu(handle: Handle<RequestMenu.Props>) {
	return () => {
		let { guest, id, isFull, isTaken, progress, request, t } = handle.props;
		let taken = progress.requests.taken.find((one) => one.id === request.id);
		let headway = taken === undefined ? null : headwayText(t, progress, taken);
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel voice="person">
					<div mix={css({ inlineSize: atMost(236 + FACE_ROOM) })}>
						<Speaking face={faceOf(request.from)}>
							<Heading id={`${id}-title`}>{t(`people.${request.from}.name`)}</Heading>
							<div id={`${id}-about`} mix={css({ marginBlock: `${px(4)} ${px(6)}` })}>
								<p mix={css({ margin: "0" })}>
									{isTaken ? answerText(t, request, "waiting") : askText(t, request)}
								</p>
								<div
									mix={css({
										display: "flex",
										alignItems: "center",
										gap: px(6),
										margin: `${px(5)} 0 0`,
									})}
								>
									{request.goal.kind === "foe" || request.goal.kind === "bring" ? (
										<FoeImage species={request.goal.species} width={32} height={32} />
									) : null}
									<p mix={css({ flex: "1", minInlineSize: "0", margin: "0", color: INK.gold })}>
										{goalText(t, request)}
									</p>
								</div>
								{headway === null ? null : <p mix={css({ margin: "0" })}>{headway}</p>}
								<p mix={css({ margin: "0", color: INK.quiet })}>
									{t("requests.pay", { pay: request.pay })}
								</p>
								{request.goal.kind === "escort" ? (
									<p mix={css({ margin: `${px(4)} 0 0`, color: INK.quiet })}>
										{t("requests.escort.terms")}
									</p>
								) : null}
								{guest === null || guest === "coming" || (isFull && !isTaken) ? null : (
									<p mix={css({ margin: `${px(4)} 0 0`, color: INK.quiet })}>
										{t(`requests.guest.${guest}`)}
									</p>
								)}
								{isFull && !isTaken ? (
									<p mix={css({ margin: `${px(4)} 0 0`, color: "#ffa878" })}>
										{t("requests.menu.full", { count: REQUESTS.most })}
									</p>
								) : null}
							</div>
						</Speaking>
						<Menu>
							<Choice intent="back" autofocus>
								{t(isTaken ? "requests.menu.go" : "requests.menu.decline")}
							</Choice>
							{isTaken && guest === "comes" ? (
								<Choice intent="together">{t("requests.menu.together")}</Choice>
							) : null}
							{isFull && !isTaken ? null : (
								<Choice intent="offer">
									{t(isTaken ? "requests.menu.drop" : "requests.menu.accept")}
								</Choice>
							)}
						</Menu>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
