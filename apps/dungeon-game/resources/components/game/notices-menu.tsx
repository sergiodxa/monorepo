/**
 * The board in the street: every notice of today with its floor, to be read and nothing else. The pointer
 * starts on the way out, and goes up through the notices when there are more than fit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { NoticeWords } from "~/app/services/play/notice-board";

import { atMost, SAFE } from "~/app/services/play/page";

import { FoeImage } from "./foe-image";
import { GameDialog } from "./game-dialog";
import { Choice, Menu, Pointer } from "./menu";
import { More } from "./more";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** What the window takes besides its notices: the frame, the title, the line under it and the way out. */
const AROUND = 72;

/** A notice ready to be shown. */
export interface NoticePaper extends NoticeWords {
	id: string;
	/** Where it happens, or null for the town. */
	floor: number | null;
}

namespace Paper {
	export interface Props {
		t: I18n["t"];
		paper: NoticePaper;
	}
}

/** One notice. The pointer stops at it so a long board can be read without a mouse. */
function Paper(handle: Handle<Paper.Props>) {
	return () => {
		let { paper, t } = handle.props;
		return (
			<button
				type="button"
				name="notice"
				value={paper.id}
				mix={css({
					display: "flex",
					margin: "0",
					padding: `${px(3)} ${px(4)}`,
					border: "0",
					background: "none",
					color: INK.text,
					textAlign: "start",
					cursor: "default",
					"&:focus": { outline: "none", background: INK.row },
					"&:focus > [data-pointer]": { visibility: "visible" },
				})}
			>
				<Pointer />
				{paper.foe === null ? null : (
					<span mix={css({ paddingInlineEnd: px(5) })}>
						<FoeImage species={paper.foe} width={28} height={28} />
					</span>
				)}
				<span mix={css({ flex: "1", minInlineSize: "0" })}>
					<span mix={css({ display: "flex", justifyContent: "space-between", gap: px(8) })}>
						<span mix={css({ color: INK.gold })}>{paper.title}</span>
						<span mix={css({ whiteSpace: "nowrap" })}>
							{paper.floor === null ? null : t("board.floor", { floor: paper.floor })}
						</span>
					</span>
					<span mix={css({ display: "block" })}>{paper.text}</span>
				</span>
			</button>
		);
	};
}

namespace NoticesMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		papers: ReadonlyArray<NoticePaper>;
		/** Whether somebody asks for help, which is answered by talking to them. */
		hasRequests: boolean;
	}
}

/** Shows the board. The page takes its only choice as stepping away. */
export function NoticesMenu(handle: Handle<NoticesMenu.Props>) {
	return () => {
		let { hasRequests, id, papers, t } = handle.props;
		let page = `100dvh - ${SAFE.top} - ${SAFE.bottom}`;
		let isEmpty = papers.length === 0;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-papers`}>
				<Panel voice="guild">
					<div mix={css({ inlineSize: atMost(270) })}>
						<Heading id={`${id}-title`}>{t("board.title")}</Heading>
						{hasRequests ? (
							<p mix={css({ margin: `${px(1)} 0 0`, color: INK.quiet })}>{t("board.help")}</p>
						) : null}
						<div
							id={`${id}-papers`}
							mix={css({
								maxBlockSize: `min(${px(190)}, calc(${page} - ${px(AROUND)} - var(--finger, 0px)))`,
								margin: `${px(4)} ${px(-4)} ${px(5)}`,
								overflowY: "auto",
								overscrollBehavior: "contain",
								touchAction: "pan-y",
								scrollbarWidth: "none",
							})}
						>
							{isEmpty ? (
								<p mix={css({ margin: `0 ${px(4)}` })}>{t("board.empty")}</p>
							) : (
								<Menu>
									{papers.map((paper) => (
										<Paper key={paper.id} t={t} paper={paper} />
									))}
								</Menu>
							)}
							<More />
						</div>
						<div mix={css({ marginInline: px(-4) })}>
							<Menu>
								<Choice intent="back" autofocus>
									{t("board.leave")}
								</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
