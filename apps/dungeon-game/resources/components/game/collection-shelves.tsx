/**
 * The shelves of the Collection, for its window: each set begun with a place for every piece, empty ones in the
 * shape of what goes there, and under them the rest of the pieces kept for good, by group.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Collection } from "~/app/services/game/collection";
import type { SetId } from "~/app/services/game/sets/kinds";
import type { Progress } from "~/app/services/game/types";
import type { SetPieceLine } from "~/app/services/play/set-book";

import { iconOfPiece } from "~/app/services/play/items";
import { NARROW, SAFE } from "~/app/services/play/page";
import { setPage } from "~/app/services/play/set-book";
import { isComing, placeId } from "~/app/services/play/showcase";
import { FRAME } from "~/resources/art/loot-icons";

import { ItemSlot, Slot } from "./item-slot";
import { INK } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** What the window takes besides the shelves: the frame, the title, what just happened and the foot. */
const AROUND = { wide: 146, narrow: 184 } as const;

/** How tall the shelves are at most: four of them on a wide page, and seven on a narrow one. */
const TALLEST = { wide: 158, narrow: 272 } as const;

/** The height the page leaves for the shelves. */
function heightWith(around: number, most: number): string {
	let page = `100dvh - ${SAFE.top} - ${SAFE.bottom} - ${px(around)}`;
	return `min(${px(most)}, ${page} - max(0px, var(--finger, 0px) - ${px(12)}))`;
}

/** The dark the shape of a piece that is not there is drawn in. */
const SHADE = "#2c3468";

/** Where a piece is while its place is empty. */
const PLACE_TEXTS = {
	worn: "worn",
	owned: "missing",
	missing: "missing",
} as const satisfies Record<SetPieceLine["state"], string>;

namespace EmptyPlace {
	export interface Props {
		t: I18n["t"];
		piece: SetPieceLine;
		/** Whether the window opens with the pointer on it. */
		autofocus: boolean;
	}
}

/** The place of a piece that is not in the Collection: its shape in an outline, and where the piece is. */
function EmptyPlace(handle: Handle<EmptyPlace.Props>) {
	return () => {
		let { autofocus, piece, t } = handle.props;
		let { id, name, state, weapon } = piece;
		let { grid, palette } = iconOfPiece(id, weapon);
		let shape = Object.fromEntries(Object.keys(palette).map((key) => [key, SHADE]));
		let text = t(`belongings.collection.places.${PLACE_TEXTS[state]}`, { item: name });
		return (
			<Slot id={placeId(id)} label={text} foot={text} isEmpty autofocus={autofocus}>
				<span
					mix={css({
						gridArea: "1 / 1",
						padding: px(FRAME.inset),
						boxShadow: `inset 0 0 0 ${px(1)} ${INK.row}`,
					})}
				>
					<PixelIcon grid={grid} palette={shape} />
				</span>
			</Slot>
		);
	};
}

namespace Shelf {
	export interface Props {
		name: string;
		/** How many of its pieces are here, for a shelf with a place for each. */
		count?: string;
		isWhole?: boolean;
		/** Whether it takes the whole width. */
		isWide?: boolean;
		children: RemixNode;
	}
}

/** A shelf with its name over its slots. */
function Shelf(handle: Handle<Shelf.Props>) {
	return () => {
		let { children, count, isWhole = false, isWide = false, name } = handle.props;
		return (
			<section aria-label={name} style={{ gridColumn: isWide ? "1 / -1" : "auto" }}>
				<div
					style={{ color: isWhole ? INK.gold : INK.quiet }}
					mix={css({ display: "flex", gap: px(6), paddingInline: px(1) })}
				>
					<span>{name}</span>
					{count === undefined ? null : <span>{count}</span>}
				</div>
				<ul
					mix={css({
						display: "flex",
						flexWrap: "wrap",
						gap: px(1),
						margin: "0",
						padding: `${px(2)} ${px(1)} ${px(1)}`,
						listStyle: "none",
					})}
				>
					{children}
				</ul>
			</section>
		);
	};
}

namespace SetShelf {
	export interface Props {
		t: I18n["t"];
		progress: Progress;
		set: SetId;
		places: Collection["sets"][number]["places"];
		/** Whether the window opens with the pointer on its first place. */
		isFirst: boolean;
	}
}

/** The shelf of a set, whole once each of its places has its piece. */
function SetShelf(handle: Handle<SetShelf.Props>) {
	return () => {
		let { isFirst, places, progress, set, t } = handle.props;
		let { name, pieces } = setPage(t, progress, set);
		let count = places.filter(({ items }) =>
			items.some((item) => !isComing(progress, item)),
		).length;
		return (
			<Shelf
				name={name}
				count={t("sets.count", { count, all: places.length })}
				isWhole={count === places.length}
			>
				{places.flatMap(({ items, piece }, index) =>
					items.length === 0 ? (
						<li key={piece}>
							<EmptyPlace t={t} piece={pieces[index]!} autofocus={isFirst && index === 0} />
						</li>
					) : (
						items.map((item, turn) => (
							<li key={item.id}>
								<ItemSlot
									t={t}
									item={item}
									gear={progress.gear}
									coming={isComing(progress, item) ? t("belongings.collection.inBag") : undefined}
									autofocus={isFirst && index === 0 && turn === 0}
								/>
							</li>
						))
					),
				)}
			</Shelf>
		);
	};
}

namespace CollectionShelves {
	export interface Props {
		t: I18n["t"];
		progress: Progress;
		collection: Collection;
	}
}

/** Shows the Collection, or what goes in it while there is nothing. Its list scrolls, and the foot of the window tells each piece. */
export function CollectionShelves(handle: Handle<CollectionShelves.Props>) {
	return () => {
		let { collection, progress, t } = handle.props;
		let { groups, sets } = collection;
		let isEmpty = groups.length === 0 && sets.length === 0;
		return (
			<div
				role="group"
				aria-label={t("belongings.collection.name")}
				mix={css({
					display: "grid",
					gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
					alignContent: "start",
					gap: `${px(4)} ${px(6)}`,
					boxSizing: "border-box",
					blockSize: heightWith(AROUND.wide, TALLEST.wide),
					minBlockSize: px(36),
					marginBlock: px(3),
					overflowY: "auto",
					overscrollBehavior: "contain",
					touchAction: "pan-y",
					"& button": { scrollMarginBlock: `${px(14)} ${px(2)}` },
					[NARROW]: {
						gridTemplateColumns: "minmax(0, 1fr)",
						blockSize: heightWith(AROUND.narrow, TALLEST.narrow),
					},
				})}
			>
				{isEmpty ? (
					<p mix={css({ gridColumn: "1 / -1", margin: "0", color: INK.quiet })}>
						{t("belongings.collection.empty")}
					</p>
				) : null}
				{sets.map(({ places, set }, index) => (
					<SetShelf
						key={set}
						t={t}
						progress={progress}
						set={set}
						places={places}
						isFirst={index === 0}
					/>
				))}
				{groups.map(({ group, items }, index) => (
					<Shelf key={group} name={t(`belongings.collection.groups.${group}`)} isWide>
						{items.map((item, turn) => (
							<li key={item.id}>
								<ItemSlot
									t={t}
									item={item}
									gear={progress.gear}
									coming={isComing(progress, item) ? t("belongings.collection.inBag") : undefined}
									autofocus={sets.length === 0 && index === 0 && turn === 0}
								/>
							</li>
						))}
					</Shelf>
				))}
			</div>
		);
	};
}
