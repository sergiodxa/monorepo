/**
 * The sets of equipment the character has begun: their names on one side, and on the other the pieces of the one the
 * pointer is on, with the ones still missing in the dark, and what it does once it is worn whole.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { SetPage, SetPieceLine } from "~/app/services/play/set-book";

import { iconOfPiece } from "~/app/services/play/items";
import { atMost, NARROW, SAFE } from "~/app/services/play/page";
import { RARITY_COLORS } from "~/resources/art/loot-icons";

import { GameDialog } from "./game-dialog";
import { Choice, Menu, Pointer } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** What the window takes besides the names, on a wide page and on a narrow one. */
const AROUND = { wide: 40, narrow: 190 } as const;

/** The dark a piece still to be found is shown in, which keeps its shape. */
const SHADE = "#2c3468";

namespace SetName {
	export interface Props {
		t: I18n["t"];
		page: SetPage;
		autofocus: boolean;
	}
}

/** The color of how many pieces are owned: that of the rarity while the set works, and gold once it is whole. */
function countInk({ count, isOn, pieces }: SetPage): string {
	if (isOn) return RARITY_COLORS.set[0];
	return count === pieces.length ? INK.gold : INK.quiet;
}

/** One of the sets, with how much of it is owned. The pointer on it is what chooses it. */
function SetName(handle: Handle<SetName.Props>) {
	return () => {
		let { autofocus, page, t } = handle.props;
		let { count, id, name, pieces } = page;
		return (
			<button
				type="button"
				name="set"
				value={id}
				autofocus={autofocus}
				mix={css({
					display: "flex",
					alignItems: "center",
					minBlockSize: "var(--finger, 0px)",
					margin: "0",
					padding: `${px(1)} ${px(4)}`,
					border: "0",
					background: "none",
					color: INK.text,
					textAlign: "start",
					cursor: "pointer",
					"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
					"&:focus > [data-pointer]": { visibility: "visible" },
				})}
			>
				<Pointer />
				<span mix={css({ flex: "1", minInlineSize: "0" })}>{name}</span>
				<span style={{ color: countInk(page) }}>
					{t("sets.count", { count, all: pieces.length })}
				</span>
			</button>
		);
	};
}

namespace Piece {
	export interface Props {
		t: I18n["t"];
		piece: SetPieceLine;
	}
}

/** A piece of the set and where it is. */
function Piece(handle: Handle<Piece.Props>) {
	return () => {
		let { piece, t } = handle.props;
		let { id, name, state, weapon } = piece;
		let { grid, palette } = iconOfPiece(id, weapon);
		let isMissing = state === "missing";
		let colors = Object.fromEntries(
			Object.entries(palette).map(([key, color]) => [key, isMissing ? SHADE : color]),
		);
		return (
			<li mix={css({ display: "flex", alignItems: "center", gap: px(5) })}>
				<PixelIcon grid={grid} palette={colors} />
				<span mix={css({ display: "grid" })}>
					<span style={{ color: isMissing ? INK.quiet : "#ffffff" }}>{name}</span>
					<span style={{ color: isMissing ? INK.faint : INK.rise }}>
						{t(`sets.states.${state}`)}
					</span>
				</span>
			</li>
		);
	};
}

namespace SetsMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** Every set begun. */
		pages: ReadonlyArray<SetPage>;
		/** The one being read. */
		chosen: SetPage | null;
	}
}

/** Shows the names beside the set being read, or under it on a narrow page. The page answers the pointer moving. */
export function SetsMenu(handle: Handle<SetsMenu.Props>) {
	return () => {
		let { chosen, id, pages, t } = handle.props;
		let page = `100dvh - ${SAFE.top} - ${SAFE.bottom}`;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-about`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(290), [NARROW]: { inlineSize: atMost(206) } })}>
						<Heading id={`${id}-title`}>{t("sets.title")}</Heading>
						<p id={`${id}-about`} mix={css({ margin: `${px(3)} 0 0`, color: INK.quiet })}>
							{t("sets.about")}
						</p>
						<div
							data-grid
							mix={css({
								display: "grid",
								gridTemplateColumns: `${px(132)} minmax(0, 1fr)`,
								gridTemplateRows: "minmax(0, 1fr) auto",
								columnGap: px(10),
								marginBlockStart: px(5),
								[NARROW]: { gridTemplateColumns: "minmax(0, 1fr)", gridTemplateRows: "none" },
							})}
						>
							<div
								mix={css({
									gridRow: "1 / span 2",
									blockSize: `min(${px(130)}, calc(${page} - ${px(AROUND.wide)}))`,
									marginInlineStart: px(-4),
									overflowY: "auto",
									overscrollBehavior: "contain",
									touchAction: "pan-y",
									scrollbarWidth: "none",
									[NARROW]: {
										gridRow: "2",
										blockSize: `min(${px(110)}, calc(${page} - ${px(AROUND.narrow)} - var(--finger, 0px)))`,
										marginInlineEnd: px(-4),
									},
								})}
							>
								<Menu>
									{pages.map((one, index) => (
										<SetName key={one.id} t={t} page={one} autofocus={index === 0} />
									))}
								</Menu>
							</div>
							<div
								aria-live="polite"
								mix={css({
									[NARROW]: { gridRow: "1", minBlockSize: px(76), marginBlockEnd: px(5) },
								})}
							>
								{chosen === null ? null : (
									<>
										<ul
											mix={css({
												display: "grid",
												gap: px(2),
												margin: "0",
												padding: "0",
												listStyle: "none",
											})}
										>
											{chosen.pieces.map((piece) => (
												<Piece key={piece.id} t={t} piece={piece} />
											))}
										</ul>
										<p
											style={{ color: chosen.isOn ? RARITY_COLORS.set[0] : INK.gold }}
											mix={css({ margin: `${px(5)} 0 0` })}
										>
											{t(chosen.isOn ? "sets.on" : "sets.whole", { gives: chosen.gives })}
										</p>
									</>
								)}
							</div>
							<div mix={css({ marginInline: px(-4) })}>
								<Menu>
									<Choice intent="back">{t("sets.back")}</Choice>
								</Menu>
							</div>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
