/**
 * The map of the whole floor, with what each mark on it means. It shows what the player already found,
 * so looking at it gives nothing of the floor away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { FloorMap, Mark } from "~/app/services/play/floor-map";

import { MARKS } from "~/app/services/play/floor-map";

import { GameDialog } from "./game-dialog";
import { markOf, ROOM_PAINT, RoomIcon, WAY_PAINT } from "./map-icons";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** The least the window takes, so its texts have room on a floor with one room known. */
const LEAST = 172;

/** The size of a mark on a room, with the space between two of them. */
const MARK = { width: 9, height: 8, gap: 2 } as const;

/** The name of each mark in the legend. */
const NAMES = {
	guardian: "guardian",
	request: "request",
	bag: "bag",
	sanctuary: "sanctuary",
	chest: "chest",
	"stairs-down": "stairsDown",
	campfire: "campfire",
	"stairs-up": "stairsUp",
	passage: "passage",
} as const satisfies Record<Mark, string>;

namespace Drawn {
	export interface Props {
		map: FloorMap;
		label: string;
	}
}

/** The rooms and the ways between them. */
function Drawn(handle: Handle<Drawn.Props>) {
	return () => {
		let { label, map } = handle.props;
		return (
			<div
				role="img"
				aria-label={label}
				style={{ inlineSize: px(map.width), blockSize: px(map.height) }}
				mix={css({ position: "relative", margin: "auto" })}
			>
				<svg
					aria-hidden="true"
					viewBox={`0 0 ${map.width} ${map.height}`}
					mix={css({
						position: "absolute",
						inlineSize: "100%",
						blockSize: "100%",
						shapeRendering: "crispEdges",
					})}
				>
					{map.ways.map(({ height, width, x, y }) => (
						<rect key={`${x} ${y}`} x={x} y={y} width={width} height={height} fill={WAY_PAINT} />
					))}
					{map.rooms.map(({ height, id, state, width, x, y }) => {
						let { fill, lit, shade } = ROOM_PAINT[state];
						return (
							<g key={id}>
								<rect x={x} y={y} width={width} height={height} fill={shade} />
								<rect x={x} y={y} width={width - 1} height={height - 1} fill={lit} />
								<rect x={x + 1} y={y + 1} width={width - 2} height={height - 2} fill={fill} />
							</g>
						);
					})}
				</svg>
				{map.rooms.flatMap(({ height, id, marks, width, x, y }) => {
					let wide = marks.length * (MARK.width + MARK.gap) - MARK.gap;
					return marks.map((mark, index) => {
						let { grid, palette } = markOf(mark);
						let left = x + Math.floor((width - wide) / 2) + index * (MARK.width + MARK.gap);
						return (
							<span
								key={`${id} ${mark}`}
								style={{ left: px(left), top: px(y + Math.floor((height - MARK.height) / 2)) }}
								mix={css({ position: "absolute" })}
							>
								<PixelIcon grid={grid} palette={palette} />
							</span>
						);
					});
				})}
			</div>
		);
	};
}

namespace Entry {
	export interface Props {
		/** The drawing it explains. */
		children: RemixNode;
		name: string;
	}
}

/** One line of the legend. */
function Entry(handle: Handle<Entry.Props>) {
	return () => (
		<li mix={css({ display: "flex", alignItems: "center", gap: px(4) })}>
			{handle.props.children}
			<span>{handle.props.name}</span>
		</li>
	);
}

namespace MapMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		floor: number;
		/** The name of the place the floor is in. */
		place: string;
		map: FloorMap;
		/** Whether going back leads to the pause, which opened it, instead of the game. */
		isOverPause?: boolean;
	}
}

/** Shows the map. Its only choice goes back to the game. */
export function MapMenu(handle: Handle<MapMenu.Props>) {
	return () => {
		let { floor, id, isOverPause = false, map, place, t } = handle.props;
		let marks = MARKS.filter((mark) => map.rooms.some((room) => room.marks.includes(mark)));
		let count = map.rooms.filter(({ state }) => state !== "seen").length;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div style={{ minInlineSize: px(LEAST), inlineSize: px(map.width + 12) }}>
						<Heading id={`${id}-title`}>{t("map.title", { floor })}</Heading>
						<p mix={css({ margin: `${px(2)} 0 0`, color: INK.quiet })}>{place}</p>
						<div
							mix={css({
								marginBlock: px(5),
								padding: px(6),
								background: INK.well,
								boxShadow: `inset ${px(1)} ${px(1)} 0 ${INK.seam}, inset ${px(-1)} ${px(-1)} 0 ${INK.row}`,
							})}
						>
							<Drawn map={map} label={t("map.explored", { count })} />
						</div>
						<ul
							mix={css({
								display: "flex",
								flexWrap: "wrap",
								gap: `${px(1)} ${px(10)}`,
								margin: `0 0 ${px(4)}`,
								padding: "0",
								listStyle: "none",
								color: INK.quiet,
							})}
						>
							<Entry name={t("map.here")}>
								<RoomIcon state="here" />
							</Entry>
							{map.rooms.some(({ state }) => state === "seen") ? (
								<Entry name={t("map.seen")}>
									<RoomIcon state="seen" />
								</Entry>
							) : null}
							{marks.map((mark) => (
								<Entry key={mark} name={t(`map.${NAMES[mark]}`)}>
									<PixelIcon {...markOf(mark)} />
								</Entry>
							))}
						</ul>
						<div mix={css({ marginInline: px(-4) })}>
							<Menu>
								<Choice intent="back" autofocus>
									{t(isOverPause ? "options.back" : "map.back")}
								</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
