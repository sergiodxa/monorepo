/**
 * The chest at home beside the bag: pressing an item moves it to the other side, and under each side
 * there is a way to move everything and the coins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Store } from "~/app/services/game/inventory";
import type { Progress } from "~/app/services/game/types";

import { capacityOf, slotsTaken } from "~/app/services/game/inventory";
import { atMost, NARROW, SAFE } from "~/app/services/play/page";
import { ordinaryIn } from "~/app/services/play/stash";

import { GameDialog } from "./game-dialog";
import { Back, Rule } from "./inventory-menu";
import { Token } from "./item-icon";
import { FOOTED, ItemSlot, SlotGrid } from "./item-slot";
import { Choice } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** The room inside the window. */
const WIDTH = 286;

/** What the window takes besides the slots: the frame, the title, the buttons under them and the foot. */
const AROUND = 156;

/** The height of a row of slots. */
const ROW = 23;

/** How tall the slots can be before they scroll, which is never less than one row and a half. */
const SLOTS_HEIGHT = `calc(100dvh - ${SAFE.top} - ${SAFE.bottom} - ${px(AROUND)} - var(--finger, 0px))`;

/** The two sides, with the `intent` of what moves everything and the coins out of each. */
const SIDES = [
	{ store: "chest", all: "take-all", coins: "take-coins" },
	{ store: "bag", all: "store-all", coins: "store-coins" },
] as const;

/** The texts of those buttons. */
const TEXTS = {
	chest: { name: "chest.name", all: "chest.takeAll", coins: "chest.takeCoins" },
	bag: { name: "bag", all: "chest.storeAll", coins: "chest.storeCoins" },
} as const satisfies Record<Store, Record<string, string>>;

namespace ChestMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		progress: Progress;
		/** What just happened. */
		says: string;
	}
}

/** Shows both sides. The page listens to its bubbling `click` events. */
export function ChestMenu(handle: Handle<ChestMenu.Props>) {
	return () => {
		let { id, progress, says, t } = handle.props;
		let stored = ordinaryIn(progress);
		let first = progress.bag.items[0] ?? stored[0];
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
						<div>
							<Heading id={`${id}-title`}>{t("belongings.chest.title")}</Heading>
							<p role="status" mix={css({ margin: "0" })}>
								{says}
							</p>
						</div>
						<div
							mix={css({
								display: "flex",
								justifyContent: "space-between",
								marginBlock: px(3),
								[NARROW]: { display: "grid", gap: px(3) },
							})}
						>
							{SIDES.map(({ all, coins, store }) => {
								let items = store === "bag" ? progress.bag.items : stored;
								let held = store === "bag" ? progress.coins : progress.chest.coins;
								let amount = t("amounts.whole", { count: held });
								let size = capacityOf(progress, store) + items.length - slotsTaken(progress, store);
								let name = t(`belongings.${TEXTS[store].name}`);
								return (
									<section key={store} aria-label={name}>
										<div
											mix={css({
												display: "flex",
												justifyContent: "space-between",
												paddingInline: px(2),
												color: INK.quiet,
											})}
										>
											<span>{name}</span>
											<span>{t("belongings.room", { count: items.length, most: size })}</span>
										</div>
										<div
											mix={css({
												minBlockSize: px(ROW * 1.5),
												maxBlockSize: `min(${px(ROW * 4 + 1)}, ${SLOTS_HEIGHT})`,
												overflowY: "auto",
												overscrollBehavior: "contain",
												touchAction: "pan-y",
												[NARROW]: {
													maxBlockSize: `min(${px(ROW * 4 + 1)}, (${SLOTS_HEIGHT} - ${px(104)}) / 2)`,
												},
											})}
										>
											<SlotGrid label={name} columns={6} size={size} items={items}>
												{(item) => (
													<ItemSlot
														t={t}
														item={item}
														gear={progress.gear}
														autofocus={item === first}
													/>
												)}
											</SlotGrid>
										</div>
										<div
											mix={css({
												display: "flex",
												flexWrap: "wrap",
												justifyContent: "space-between",
											})}
										>
											<Choice intent={all} autofocus={first === undefined && store === "chest"}>
												{t(`belongings.${TEXTS[store].all}`)}
											</Choice>
											<Choice intent={coins}>
												<span
													aria-label={`${t(`belongings.${TEXTS[store].coins}`)}: ${amount}`}
													mix={css({ display: "flex", gap: px(4) })}
												>
													<span mix={css({ paddingBlockStart: px(2) })}>
														<Token of="coin" label={t("trade.coins")} />
													</span>
													{amount}
												</span>
											</Choice>
										</div>
									</section>
								);
							})}
						</div>
						<Back>{t("belongings.chest.leave")}</Back>
						<Rule />
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
