/**
 * The list of the games of this browser, each with enough to tell it from the others: the character, the
 * god, how far they got, and whether they have one life or used cheats. A free place offers a new game, and
 * under the places a game goes to a file or comes from one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css, ref } from "remix/component";

import type { GamesNews, Place, Purpose } from "~/app/services/play/games";
import type { KeptGame, Slot } from "~/app/services/play/slots";
import type { Picture } from "~/resources/art/sprite";

import { levelOf } from "~/app/services/game/growth/layers";
import { atMost, NARROW } from "~/app/services/play/page";
import { isOpenable } from "~/app/services/play/slots";
import { KEEPER } from "~/resources/art/keeper";

import { GameDialog } from "./game-dialog";
import { Choice, Menu, Pointer } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** The part of a character's drawing that shows, from the hair to the chest, in its own pixels. */
const BUST = { width: 28, height: 26, x: 2, y: 4 } as const;

/** The size of a figure without what stands around its head, in pixels of its drawing. */
const FIGURE = { width: 32, height: 48 } as const;

/** The bin that deletes a game. */
const BIN = [
	"...ooo...",
	".ooooooo.",
	".........",
	".ooooooo.",
	".o.o.o.o.",
	".o.o.o.o.",
	".o.o.o.o.",
	".o.o.o.o.",
	".ooooooo.",
];

namespace Bust {
	export interface Props {
		/** The character from the front, or null while they are drawn and for a place without one. */
		picture: Picture | null;
	}
}

/** The character of a game, in a place sunk into the window that keeps its size while it is empty. */
function Bust(handle: Handle<Bust.Props>) {
	let canvas: HTMLCanvasElement | null = null;

	/** Copies the drawing as it is now. */
	function paint(): void {
		let context = canvas?.getContext("2d");
		if (context === undefined || context === null) return;
		context.clearRect(0, 0, BUST.width, BUST.height);
		let { picture } = handle.props;
		if (picture === null) return;
		let [left, top] = [(picture.width - FIGURE.width) / 2, picture.height - FIGURE.height];
		context.drawImage(picture, -BUST.x - left, -BUST.y - top);
	}

	return () => {
		handle.queueTask(paint);
		return (
			<canvas
				width={BUST.width}
				height={BUST.height}
				aria-hidden="true"
				mix={[
					css({
						display: "block",
						flex: "none",
						inlineSize: px(BUST.width),
						blockSize: px(BUST.height),
						marginInlineEnd: px(6),
						background: INK.well,
						outline: `${px(1)} solid ${INK.seam}`,
						imageRendering: "pixelated",
					}),
					ref((node: HTMLCanvasElement) => {
						canvas = node;
						KEEPER.view(node, paint);
						paint();
					}),
				]}
			/>
		);
	};
}

namespace Summary {
	export interface Props {
		t: I18n["t"];
		game: KeptGame;
	}
}

/** How far a game got, with the marks it carries. */
function Summary(handle: Handle<Summary.Props>) {
	return () => {
		let { game, t } = handle.props;
		let { cheats, day, deepest, god, growth, world } = game.progress;
		return (
			<>
				<Line>
					<span>{god === null ? t("games.godless") : t(`gods.${god}.name`)}</span>
					{world?.hardcore === true ? (
						<span mix={css({ color: INK.gold })}>{t("story.hardcore.hardcore")}</span>
					) : null}
					{cheats.used ? <span mix={css({ color: "#ffa878" })}>{t("cheats.mark")}</span> : null}
				</Line>
				<Line>
					<span>{t("growth.level", { level: levelOf(growth) })}</span>
					<span>{t("games.day", { day })}</span>
					<span>{t("games.deepest", { floor: deepest })}</span>
				</Line>
			</>
		);
	};
}

namespace Line {
	export interface Props {
		children: RemixNode;
	}
}

/** Short facts side by side, which go on below when the page is narrow. */
function Line(handle: Handle<Line.Props>) {
	return () => (
		<span mix={css({ display: "flex", flexWrap: "wrap", columnGap: px(10) })}>
			{handle.props.children}
		</span>
	);
}

namespace PlaceRow {
	export interface Props {
		t: I18n["t"];
		place: Place;
		picture: Picture | null;
		/** Whether it can be deleted from here. */
		isDeletable: boolean;
		/** Whether a free one begins a game, instead of taking the one of a file. */
		isStart: boolean;
		autofocus: boolean;
	}
}

/**
 * One place, with the button that deletes its game beside it. The gap under it keeps a step to the side
 * in its own row.
 */
function PlaceRow(handle: Handle<PlaceRow.Props>) {
	return () => {
		let { autofocus, isDeletable, isStart, picture, place, t } = handle.props;
		let { kept, slot } = place;
		return (
			<div mix={css({ display: "flex", marginBlockEnd: px(1) })}>
				<button
					type="button"
					name="intent"
					value="pick-game"
					data-place={slot}
					autofocus={autofocus}
					mix={css({
						display: "flex",
						alignItems: "center",
						flex: "1",
						minInlineSize: "0",
						margin: "0",
						padding: `${px(3)} ${px(4)}`,
						border: "0",
						background: "none",
						color: INK.quiet,
						textAlign: "start",
						cursor: "pointer",
						"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
						"&:focus > [data-pointer]": { visibility: "visible" },
					})}
				>
					<Pointer />
					<Bust picture={kept === null ? null : picture} />
					<span mix={css({ flex: "none", inlineSize: px(12) })}>{slot}</span>
					<span mix={css({ flex: "1", minInlineSize: "0" })}>
						{isOpenable(kept) ? (
							<Summary t={t} game={kept} />
						) : (
							<>
								<Line>{t(`games.${kept ?? "empty"}`)}</Line>
								{kept === null && !isStart ? null : (
									<Line>{t(`games.${kept ?? "empty"}Note`)}</Line>
								)}
							</>
						)}
					</span>
				</button>
				{isDeletable && kept !== null ? (
					<button
						type="button"
						name="intent"
						value="ask-delete"
						data-erases={slot}
						aria-label={t("games.delete", { number: slot })}
						mix={css({
							display: "grid",
							placeContent: "center",
							flex: "none",
							minInlineSize: `max(var(--finger, 0px), ${px(21)})`,
							margin: "0",
							padding: "0",
							border: "0",
							background: "none",
							color: INK.quiet,
							cursor: "pointer",
							"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
						})}
					>
						<PixelIcon grid={BIN} palette={{ o: "currentColor" }} />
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
		places: ReadonlyArray<Place>;
		/** The character of a place from the front, or null until they are drawn. */
		portraitOf: (slot: Slot) => Picture | null;
		/** What choosing a place does. */
		purpose: Purpose;
		/** What there is to tell about the files, or null for nothing. */
		news?: GamesNews | null;
	}
}

/** The heading of the list for each thing a place is chosen for. */
const TITLES = {
	play: "games.title",
	replace: "title.new",
	copy: "games.copy",
	place: "games.place",
} as const satisfies Record<Purpose, string>;

/** What the list asks for when choosing a place does something else than playing. */
const NOTES = {
	replace: "games.full",
	copy: "games.copyNote",
	place: "games.placeNote",
} as const;

/** Shows the list. The page answers its bubbling `click` events with the place each button names. */
export function GamesMenu(handle: Handle<GamesMenu.Props>) {
	return () => {
		let { id, news = null, places, portraitOf, purpose, t } = handle.props;
		let games = places.filter(({ kept }) => isOpenable(kept));
		let shown = purpose === "copy" ? games : places;
		return (
			<GameDialog
				id={id}
				labelledby={`${id}-title`}
				describedby={purpose === "play" ? undefined : `${id}-note`}
			>
				<Panel>
					<div mix={css({ inlineSize: atMost(284), [NARROW]: { inlineSize: atMost(206) } })}>
						<Heading id={`${id}-title`}>{t(TITLES[purpose])}</Heading>
						{purpose === "play" ? null : (
							<p id={`${id}-note`} mix={css({ margin: `${px(3)} 0 0` })}>
								{t(NOTES[purpose])}
							</p>
						)}
						<p
							role="status"
							mix={css({
								margin: "0",
								"&:not(:empty)": { marginBlockStart: px(3) },
								color: news === "copied" || news === "placed" ? INK.rise : "#ffa878",
							})}
						>
							{news === null ? null : t(`games.news.${news}`)}
						</p>
						<div data-grid mix={css({ marginBlockStart: px(5) })}>
							<Menu>
								{shown.map((place, index) => (
									<PlaceRow
										key={place.slot}
										t={t}
										place={place}
										picture={portraitOf(place.slot)}
										isDeletable={purpose === "play"}
										isStart={purpose !== "place"}
										autofocus={index === 0}
									/>
								))}
								{purpose === "play" && games.length > 0 ? (
									<Choice intent="copy-game">{t("games.copy")}</Choice>
								) : null}
								{purpose === "play" ? (
									<Choice intent="place-game">{t("games.bring")}</Choice>
								) : null}
								<Choice intent={purpose === "copy" || purpose === "place" ? "games-back" : "back"}>
									{t("title.cancel")}
								</Choice>
							</Menu>
						</div>
						<input type="file" name="game-file" accept=".json,application/json" hidden />
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
