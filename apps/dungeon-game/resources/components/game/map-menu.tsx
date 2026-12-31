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
import type { Stretch } from "~/app/services/play/silhouette";

import { stretchesOf } from "~/app/services/play/silhouette";
import { MARKS } from "~/resources/art/menus/map/index";
import { ROOM_PAINT } from "~/resources/art/menus/map/room";

import { GameDialog } from "./game-dialog";
import { RoomIcon, WAY_PAINT } from "./map-icons";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** The least the window takes, so its texts have room on a floor with one room known. */
const LEAST = 192;

/** The size of a mark on a room, with the space between two of them. */
const MARK = { width: 9, height: 8, gap: 2 } as const;

/** The marks of the legend in its order: those of short names fill the columns, and the long ones end it. */
const LEGEND = [
	"chest",
	"stairs-down",
	"campfire",
	"stairs-up",
	"passage",
	"bag",
	"sanctuary",
	"request",
	"guardian",
] as const satisfies ReadonlyArray<Mark>;

/** The marks whose names need the room of two columns. */
const WIDE: ReadonlySet<Mark> = new Set<Mark>(["sanctuary", "request", "guardian"]);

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

/** The path of some stretches one pixel tall. */
function pathOf(stretches: ReadonlyArray<Stretch>): string {
	return stretches.map(({ width, x, y }) => `M${x} ${y}h${width}v1h-${width}z`).join("");
}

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
					{map.rooms.map(({ height, id, outline, state, width, x, y }) => {
						let { fill, lit, shade } = ROOM_PAINT[state];
						if (outline !== undefined) {
							let { fill: floor, lit: upper, shade: lower } = stretchesOf(outline);
							return (
								<g key={id} transform={`translate(${x} ${y})`}>
									<path d={pathOf(lower)} fill={shade} />
									<path d={pathOf(upper)} fill={lit} />
									<path d={pathOf(floor)} fill={fill} />
								</g>
							);
						}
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
						let left = x + Math.floor((width - wide) / 2) + index * (MARK.width + MARK.gap);
						return (
							<span
								key={`${id} ${mark}`}
								style={{ left: px(left), top: px(y + Math.floor((height - MARK.height) / 2)) }}
								mix={css({ position: "absolute" })}
							>
								<PixelIcon bitmap={MARKS[mark]} />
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
		/** Whether its name takes two columns. */
		isWide?: boolean;
	}
}

/** One entry of the legend. Every drawing takes the same width, so the names line up below each other. */
function Entry(handle: Handle<Entry.Props>) {
	return () => (
		<li
			style={{ gridColumn: handle.props.isWide === true ? "span 2" : undefined }}
			mix={css({ display: "flex", alignItems: "center", gap: px(4) })}
		>
			<span mix={css({ display: "grid", placeItems: "center", inlineSize: px(12), flexShrink: 0 })}>
				{handle.props.children}
			</span>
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
		let marks = LEGEND.filter((mark) => map.rooms.some((room) => room.marks.includes(mark)));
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
								display: "grid",
								gridTemplateColumns: "repeat(3, max-content)",
								justifyContent: "space-between",
								gap: `${px(1)} ${px(8)}`,
								margin: `0 0 ${px(4)}`,
								padding: "0",
								listStyle: "none",
								color: INK.quiet,
							})}
						>
							<Entry name={t("map.here")}>
								<RoomIcon state="here" />
							</Entry>
							{marks.map((mark) => (
								<Entry key={mark} name={t(`map.${NAMES[mark]}`)} isWide={WIDE.has(mark)}>
									<PixelIcon bitmap={MARKS[mark]} />
								</Entry>
							))}
							{map.rooms.some(({ state }) => state === "seen") ? (
								<Entry name={t("map.seen")} isWide>
									<RoomIcon state="seen" />
								</Entry>
							) : null}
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
