/**
 * The games of this browser on a screen of their own: a list that scrolls, with the face of each character
 * and enough to tell the game from the others, under the way to begin another one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css, ref } from "remix/component";

import type { Place, Purpose } from "~/app/services/play/games";
import type { KeptGame } from "~/app/services/play/slots";
import type { Plate } from "~/resources/art/bitmap";

import { aboutGame, factsOf } from "~/app/services/play/game-words";
import { outfitOf } from "~/app/services/play/outfit";
import { atMost, SAFE } from "~/app/services/play/page";
import { isOpenable } from "~/app/services/play/slots";
import { FACE_SIZE, ownFace } from "~/resources/art/faces";
import { BIN } from "~/resources/art/menus/bin";
import { BROKEN } from "~/resources/art/menus/marks/broken";
import { CHEATED } from "~/resources/art/menus/marks/cheated";
import { LAST_PLAYED } from "~/resources/art/menus/marks/last-played";
import { NEWER } from "~/resources/art/menus/marks/newer";
import { ONE_LIFE } from "~/resources/art/menus/marks/one-life";

import { Face } from "./face";
import { GameDialog } from "./game-dialog";
import { Choice, Menu, Pointer } from "./menu";
import { More } from "./more";
import { Heading, INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** How many times larger than its drawing a face is. */
const SCALE = 3;

/** The side of the box of a face, with the line around it. */
const FACE_BOX = FACE_SIZE * SCALE + 2;

/** What the window leaves around its content over and under it: its frame, its line and its padding. */
const AROUND = 22;

/** The narrowest a row can be before the list goes in fewer columns. */
const COLUMN = 188;

/** What takes the place of the face in a game that cannot be opened, by why. */
const STAND_INS = {
	broken: { bitmap: BROKEN },
	newer: { bitmap: NEWER },
} as const satisfies Record<string, Plate>;

/** How far from the list a row begins to be drawn, so its face is there by the time it scrolls into sight. */
const AHEAD = "50% 0px";

namespace Portrait {
	export interface Props {
		game: KeptGame;
	}
}

/**
 * The face of the character of a game, drawn once its row comes near the screen. It keeps its place until then,
 * so the list has its whole height from the start.
 */
function Portrait(handle: Handle<Portrait.Props>) {
	let isNear = false;
	let drawn: { from: string; face: Plate } | null = null;

	/** Waits for the row to come near the part of the list in sight. */
	function watch(node: HTMLElement, signal: AbortSignal): void {
		let observer = new IntersectionObserver(
			(entries) => {
				if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
				observer.disconnect();
				isNear = true;
				void handle.update();
			},
			{ root: node.closest("[data-games]"), rootMargin: AHEAD },
		);
		observer.observe(node);
		signal.addEventListener("abort", () => observer.disconnect());
	}

	/** The face as the character looks now, which is drawn again only when that changes. */
	function draw(): Plate {
		let { look, progress } = handle.props.game;
		let outfit = outfitOf(progress.gear);
		let from = JSON.stringify([look, outfit]);
		if (drawn?.from !== from) drawn = { from, face: ownFace(look, outfit) };
		return drawn.face;
	}

	return () => (
		<span mix={[css({ display: "block", blockSize: "100%" }), ref(watch)]}>
			{isNear ? <Face of={draw()} scale={SCALE} /> : null}
		</span>
	);
}

namespace Line {
	export interface Props {
		/** Whether it is one of the facts that tell a game from the others at a glance. */
		isBright?: boolean;
		children: RemixNode;
	}
}

/** One fact about a game, always on a line of its own, so every row reads the same. */
function Line(handle: Handle<Line.Props>) {
	return () => {
		let { children, isBright = false } = handle.props;
		return (
			<span style={{ color: isBright ? "#ffffff" : INK.quiet }} mix={css({ display: "block" })}>
				{children}
			</span>
		);
	};
}

namespace Summary {
	export interface Props {
		t: I18n["t"];
		game: KeptGame;
	}
}

/** How far a game got. */
function Summary(handle: Handle<Summary.Props>) {
	return () => {
		let { game, t } = handle.props;
		let [level, god, day] = factsOf(t, game);
		return (
			<>
				<Line isBright>{level}</Line>
				<Line isBright>{god}</Line>
				<Line>{day}</Line>
				<Line>{t("games.deepest", { floor: game.progress.deepest })}</Line>
			</>
		);
	};
}

namespace Marks {
	export interface Props {
		t: I18n["t"];
		kept: Place["kept"];
		/** Whether it is the game the title continues. */
		isLast: boolean;
	}
}

/** What sets a game apart, as icons in the corner of its row. A screen reader and a mouse at rest get their names. */
function Marks(handle: Handle<Marks.Props>) {
	return () => {
		let { isLast, kept, t } = handle.props;
		let progress = isOpenable(kept) ? kept.progress : null;
		let marks = [
			{ isOn: isLast, bitmap: LAST_PLAYED, name: t("games.last") },
			{
				isOn: progress?.world?.hardcore === true,
				bitmap: ONE_LIFE,
				name: t("story.hardcore.hardcore"),
			},
			{ isOn: progress?.cheats.used === true, bitmap: CHEATED, name: t("cheats.mark") },
		];
		return (
			<span
				mix={css({
					position: "absolute",
					insetBlockStart: px(4),
					insetInlineEnd: px(4),
					display: "flex",
					gap: px(4),
				})}
			>
				{marks
					.filter(({ isOn }) => isOn)
					.map(({ bitmap, name }) => (
						<span key={name} title={name}>
							<PixelIcon bitmap={bitmap} label={name} />
						</span>
					))}
			</span>
		);
	};
}

namespace GameRow {
	export interface Props {
		t: I18n["t"];
		place: Place;
		/** Whether it is the game the title continues. */
		isLast: boolean;
		/** Whether it can be deleted from here. */
		isDeletable: boolean;
		autofocus: boolean;
	}
}

/** One game, with the button that deletes it beside it. */
function GameRow(handle: Handle<GameRow.Props>) {
	return () => {
		let { autofocus, isDeletable, isLast, place, t } = handle.props;
		let { kept, slot } = place;
		return (
			<div mix={css({ display: "flex", background: INK.well })}>
				<button
					type="button"
					name="intent"
					value="pick-game"
					data-place={slot}
					autofocus={autofocus}
					mix={css({
						position: "relative",
						display: "flex",
						alignItems: "center",
						flex: "1",
						minInlineSize: "0",
						margin: "0",
						padding: `${px(3)} ${px(3)}`,
						border: "0",
						background: "none",
						color: INK.quiet,
						textAlign: "start",
						cursor: "pointer",
						"&:focus": { outline: "none", background: INK.row },
						"&:focus > [data-pointer]": { visibility: "visible" },
					})}
				>
					<Pointer />
					<span
						mix={css({
							flex: "none",
							inlineSize: px(FACE_BOX),
							blockSize: px(FACE_BOX),
							marginInlineEnd: px(5),
							background: INK.window,
						})}
					>
						{isOpenable(kept) ? (
							<Portrait game={kept} />
						) : (
							<Face of={STAND_INS[kept]} scale={SCALE} />
						)}
					</span>
					<span mix={css({ flex: "1", minInlineSize: "0" })}>
						{isOpenable(kept) ? (
							<Summary t={t} game={kept} />
						) : (
							<Line>
								<span mix={css({ color: "#ffa878" })}>{t(`games.${kept}`)}</span>
							</Line>
						)}
						{kept === "newer" ? <Line>{t("games.newerNote")}</Line> : null}
					</span>
					<Marks t={t} kept={kept} isLast={isLast} />
				</button>
				{isDeletable ? (
					<button
						type="button"
						name="intent"
						value="ask-delete"
						data-erases={slot}
						aria-label={aboutGame(t, kept, t("games.delete"))}
						mix={css({
							display: "grid",
							placeContent: "start center",
							flex: "none",
							minInlineSize: `max(var(--finger, 0px), ${px(18)})`,
							margin: "0",
							padding: `${px(4)} 0 0`,
							border: "0",
							background: "none",
							color: INK.quiet,
							cursor: "pointer",
							"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
						})}
					>
						<PixelIcon bitmap={BIN} isInked />
					</button>
				) : null}
			</div>
		);
	};
}

namespace GamesMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** What there is in the browser, in the order to show it. */
		places: ReadonlyArray<Place>;
		/** The place of the game the title continues, or null for none. */
		last: number | null;
		/** What choosing a game does. */
		purpose: Purpose;
		/** Whether the player asked for another game and the browser has no room for it. */
		isFull: boolean;
	}
}

/**
 * Shows the screen. Its heading and its choices stay over the list while it scrolls. The page answers its
 * bubbling `click` events with the place each button names.
 */
export function GamesMenu(handle: Handle<GamesMenu.Props>) {
	return () => {
		let { id, isFull, last, places, purpose, t } = handle.props;
		let isCopy = purpose === "copy";
		let shown = isCopy ? places.filter(({ kept }) => isOpenable(kept)) : places;
		return (
			<GameDialog id={id} labelledby={`${id}-title`} describedby={`${id}-note`} covers>
				<Panel>
					<div
						data-grid
						mix={css({
							display: "grid",
							gridTemplateRows: "auto minmax(0, 1fr)",
							gap: px(4),
							inlineSize: atMost(9999),
							blockSize: `calc(100dvh - ${SAFE.top} - ${SAFE.bottom} - ${px(AROUND)})`,
						})}
					>
						<div>
							<div
								mix={css({
									display: "flex",
									flexWrap: "wrap",
									alignItems: "center",
									justifyContent: "space-between",
									columnGap: px(12),
								})}
							>
								<Heading id={`${id}-title`}>{t(isCopy ? "games.copy" : "games.title")}</Heading>
								<div style={{ "--columns": "auto auto" }}>
									<Menu>
										{isCopy ? null : <Choice intent="new">{t("title.new")}</Choice>}
										<Choice intent="back">{t("options.back")}</Choice>
									</Menu>
								</div>
							</div>
							<p
								id={`${id}-note`}
								role="status"
								style={{ color: isFull ? "#ffa878" : INK.text }}
								mix={css({ margin: "0", "&:not(:empty)": { marginBlockStart: px(3) } })}
							>
								{isFull ? t("games.full") : null}
								{isCopy ? t("games.copyNote") : null}
							</p>
						</div>
						<div
							data-games
							mix={css({
								position: "relative",
								overflowY: "auto",
								overscrollBehavior: "contain",
								touchAction: "pan-y",
								scrollbarColor: `${INK.row} ${INK.window}`,
							})}
						>
							<div
								style={{
									"--columns": `repeat(auto-fill, minmax(min(100%, ${px(COLUMN)}), 1fr))`,
								}}
								mix={css({ "& > *": { gap: px(3) } })}
							>
								<Menu>
									{shown.map((place, index) => (
										<GameRow
											key={place.slot}
											t={t}
											place={place}
											isLast={place.slot === last}
											isDeletable={!isCopy}
											autofocus={index === 0}
										/>
									))}
								</Menu>
							</div>
							<More />
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
