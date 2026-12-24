/**
 * What the character wears and what the bag holds: the figure between its six slots, the slots of the
 * bag, the crystals and the coins. Pressing an item opens what can be done with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Dye } from "~/app/services/game/look";
import type { Progress, Slot as GearSlot } from "~/app/services/game/types";
import type { ItemOptions } from "~/app/services/play/belongings";
import type { ItemSheet } from "~/app/services/play/item-words";
import type { HeroPictures } from "~/resources/art/artwork";

import { BAGS } from "~/app/services/game/balance";
import { isBurdened } from "~/app/services/game/gear";
import { capacityOf } from "~/app/services/game/inventory";
import { isTwoHanded } from "~/app/services/game/items";
import { atMost, NARROW } from "~/app/services/play/page";

import { Figure } from "./figure";
import { GameDialog } from "./game-dialog";
import { Token } from "./item-icon";
import { FOOTED, ItemDetails, ItemSlot, Slot, SlotGrid } from "./item-slot";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** The room inside the window. */
const WIDTH = 284;

/** The slots at each side of the character, from the top down. */
const SIDES = [
	["main", "off", "accessory"],
	["head", "body", "feet"],
] as const satisfies ReadonlyArray<ReadonlyArray<GearSlot>>;

namespace WornSlot {
	export interface Props {
		t: I18n["t"];
		slot: GearSlot;
		progress: Progress;
		paint: Dye | null;
	}
}

/** One of the slots the character wears something in. An empty one says what goes there. */
function WornSlot(handle: Handle<WornSlot.Props>) {
	return () => {
		let { paint, progress, slot, t } = handle.props;
		let { gear } = progress;
		let item = gear[slot];
		let isFirst = slot === "main";
		if (item !== null) {
			return <ItemSlot t={t} item={item} gear={gear} paint={paint} autofocus={isFirst} />;
		}
		let isBusy = slot === "off" && isTwoHanded(gear.main);
		let text = t(isBusy ? "belongings.busyHand" : "belongings.nothing", {
			slot: t(`belongings.slots.${slot}`),
		});
		return (
			<Slot id={`slot:${slot}`} label={text} foot={text} isEmpty autofocus={isFirst}>
				<span
					mix={css({
						margin: px(4),
						boxShadow: `inset 0 0 0 ${px(1)} ${INK.row}`,
					})}
				/>
			</Slot>
		);
	};
}

namespace InventoryMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		progress: Progress;
		/** The crystals picked up on this trip. */
		shards: number;
		pictures: HeroPictures | null;
		/** The dye of the armor worn. */
		paint: Dye | null;
	}
}

/** Shows the inventory. The page listens to its bubbling `click` events. */
export function InventoryMenu(handle: Handle<InventoryMenu.Props>) {
	return () => {
		let { id, paint, pictures, progress, shards, t } = handle.props;
		let { bag, coins, gear } = progress;
		let size = capacityOf(progress, "bag");
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div
						data-grid
						mix={css({
							...FOOTED,
							inlineSize: atMost(WIDTH),
							[NARROW]: { ...FOOTED[NARROW], inlineSize: atMost(206) },
						})}
					>
						<div mix={css({ display: "flex", justifyContent: "space-between", gap: px(8) })}>
							<Heading id={`${id}-title`}>{t("belongings.title")}</Heading>
							<span mix={css({ display: "flex", gap: px(10), color: "#ffffff" })}>
								<span mix={css({ display: "flex", gap: px(4) })}>
									<span mix={css({ paddingBlockStart: px(2) })}>
										<Token of="crystal" label={t("belongings.pouch")} />
									</span>
									{t("belongings.room", { count: shards, most: BAGS[bag.size].crystals })}
								</span>
								<span mix={css({ display: "flex", gap: px(4) })}>
									<span mix={css({ paddingBlockStart: px(2) })}>
										<Token of="coin" label={t("trade.coins")} />
									</span>
									{coins}
								</span>
							</span>
						</div>
						<div
							mix={css({
								display: "flex",
								justifyContent: "space-between",
								marginBlock: px(4),
								[NARROW]: { display: "grid", justifyItems: "center", gap: px(4) },
							})}
						>
							<div
								role="group"
								aria-label={t("belongings.worn")}
								mix={css({ display: "flex", gap: px(3), padding: px(1) })}
							>
								{SIDES.map((slots, side) => (
									<div
										key={side}
										style={{ order: side * 2 }}
										mix={css({ display: "grid", gap: px(1), alignContent: "start" })}
									>
										{slots.map((slot) => (
											<WornSlot key={slot} t={t} slot={slot} progress={progress} paint={paint} />
										))}
									</div>
								))}
								<div
									mix={css({
										order: "1",
										display: "grid",
										alignContent: "center",
										inlineSize: px(40),
										blockSize: px(68),
										background: INK.well,
									})}
								>
									{pictures === null ? null : <Figure pictures={pictures} scale={1} />}
								</div>
							</div>
							<SlotGrid
								label={`${t("belongings.bag")} ${bag.items.length}/${size}`}
								columns={8}
								size={size}
								items={bag.items}
							>
								{(item) => <ItemSlot t={t} item={item} gear={gear} />}
							</SlotGrid>
						</div>
						{isBurdened(gear) ? (
							<p mix={css({ margin: "0", color: INK.quiet })}>{t("belongings.burden")}</p>
						) : null}
						<Back>{t("belongings.back")}</Back>
						<Rule />
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** The line over the foot of a window with slots. */
export function Rule() {
	return () => (
		<div
			aria-hidden="true"
			mix={css({
				position: "absolute",
				insetInline: "0",
				insetBlockEnd: `calc(var(--foot) - ${px(2)})`,
				blockSize: px(1),
				background: INK.row,
			})}
		/>
	);
}

namespace Back {
	export interface Props {
		children: string;
	}
}

/** The way back, in the corner of the foot. */
export function Back(handle: Handle<Back.Props>) {
	return () => (
		<div
			mix={css({
				position: "absolute",
				insetInlineEnd: "0",
				insetBlockEnd: "0",
			})}
		>
			<Choice intent="back">{handle.props.children}</Choice>
		</div>
	);
}

namespace ItemQuestion {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** The item chosen, or null once it is gone. */
		sheet: ItemSheet | null;
		/** What each of its properties does. */
		about: ReadonlyArray<string>;
		options: ItemOptions;
	}
}

/** What can be done with an item, and what is good to know about it before. */
export function ItemQuestion(handle: Handle<ItemQuestion.Props>) {
	return () => {
		let { about, id, options, sheet, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(212) })}>
						<div id={`${id}-title`}>
							{sheet === null ? null : <ItemDetails t={t} sheet={{ ...sheet, properties: "" }} />}
						</div>
						{about.map((text) => (
							<p key={text} mix={css({ margin: "0", color: INK.quiet })}>
								{text}
							</p>
						))}
						{options.notes.map((text) => (
							<p key={text} mix={css({ margin: `${px(3)} 0 0`, color: INK.gold })}>
								{text}
							</p>
						))}
						<div mix={css({ margin: `${px(6)} ${px(-4)} 0` })}>
							<Menu>
								{options.actions.map(({ intent, text }, index) => (
									<Choice key={intent} intent={intent} autofocus={index === 0}>
										{text}
									</Choice>
								))}
								<Choice key="back" closes={id} autofocus={options.actions.length === 0}>
									{t("belongings.back")}
								</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
