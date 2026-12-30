/**
 * The equipment the cheats make: a list with every kind of piece, every piece with a name or every set, with
 * the one under the pointer told beside it, and the window where it is given its shape and made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Refusal } from "~/app/services/game/cheats/cheats";
import type { CommissionRequest } from "~/app/services/game/economy/state";
import type { EffectId, Equipment, Gear, Material, Rarity } from "~/app/services/game/types";
import type { ForgeGroup, ForgePart } from "~/app/services/play/cheat-forge";
import type { Drawing } from "~/resources/art/item";

import { rarityOf } from "~/app/services/game/economy/artisans";
import { FORGE_PARTS } from "~/app/services/play/cheat-forge";
import { iconFor } from "~/app/services/play/items";
import { atMost, NARROW, SAFE, SIDEWAYS } from "~/app/services/play/page";
import { sheetOfMade } from "~/app/services/play/piece-numbers";
import { FRAME, RARITY_FRAMES } from "~/resources/art/loot-icons";

import { Step, Steps, Switch } from "./cheat-buttons";
import { signed, STEPS, Value } from "./cheat-windows";
import { GameDialog } from "./game-dialog";
import { ItemDetails, Slot } from "./item-slot";
import { Choice, Menu } from "./menu";
import { More } from "./more";
import { Heading, INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";
import { Tabs } from "./tabs";

/** What the window takes besides its list: the frame, the title, the parts and the way out. */
const AROUND = 84;

/** How tall the list and what is told beside it are. */
const HEIGHT = `min(${px(168)}, calc(100dvh - ${SAFE.top} - ${SAFE.bottom} - ${px(AROUND)} - var(--finger, 0px) * 2))`;

/** All a phone held sideways has for what goes inside a window, without its frame. */
const WHOLE = `calc(100dvh - ${SAFE.top} - ${SAFE.bottom} - ${px(24)})`;

/** The styles of a part of a window that moves by itself, so the rest stays in sight. */
const LIST = {
	overflowY: "auto",
	overscrollBehavior: "contain",
	touchAction: "pan-y",
	scrollbarWidth: "none",
} as const;

/** The styles of a page taller than wide, where what can be chosen goes under the piece. */
const TALL = "@media (height >= 480px) and (max-aspect-ratio: 5/4)";

namespace Framed {
	export interface Props {
		icon: Drawing;
		rarity: Rarity;
	}
}

/** The drawing of a piece in the frame of its rarity. */
function Framed(handle: Handle<Framed.Props>) {
	return () => {
		let { icon, rarity } = handle.props;
		let frame = RARITY_FRAMES[rarity];
		return (
			<span mix={css({ display: "grid", flex: "none", alignSelf: "start" })}>
				<span mix={css({ gridArea: "1 / 1" })}>
					<PixelIcon grid={frame.grid} palette={frame.palette} />
				</span>
				<span mix={css({ gridArea: "1 / 1", padding: px(FRAME.inset) })}>
					<PixelIcon grid={icon.grid} palette={icon.palette} />
				</span>
			</span>
		);
	};
}

namespace PieceCard {
	export interface Props {
		t: I18n["t"];
		piece: Equipment;
		gear: Gear;
	}
}

/** A piece as it would be made: its drawing, what it is like and its numbers. */
function PieceCard(handle: Handle<PieceCard.Props>) {
	return () => {
		let { gear, piece, t } = handle.props;
		return (
			<div mix={css({ display: "flex", gap: px(6) })}>
				<Framed icon={iconFor(piece)} rarity={piece.rarity} />
				<ItemDetails t={t} sheet={sheetOfMade(t, gear, piece)} />
			</div>
		);
	};
}

namespace ForgeMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		part: ForgePart;
		/** The room taken in the bag, and all it has. */
		bag: { count: number; most: number };
		groups: ReadonlyArray<ForgeGroup>;
		/** The one of the list whose piece is in sight. */
		chosen: string;
		piece: Equipment;
		gear: Gear;
	}
}

/** Shows the list. The page listens to its bubbling `click`, `change` and `focusin` events. */
export function ForgeMenu(handle: Handle<ForgeMenu.Props>) {
	return () => {
		let { bag, chosen, gear, groups, id, part, piece, t } = handle.props;
		let isHad = groups.some(({ entries }) => entries.some((one) => one.id === chosen && one.isHad));
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div
						mix={css({
							inlineSize: atMost(300),
							[NARROW]: { inlineSize: atMost(206) },
							[SIDEWAYS]: { inlineSize: atMost(400) },
						})}
					>
						<div mix={css({ display: "flex", justifyContent: "space-between", gap: px(8) })}>
							<Heading id={`${id}-title`}>{t("cheats.forge.title")}</Heading>
							<span mix={css({ color: "#ffffff" })}>{t("cheats.forge.bag", bag)}</span>
						</div>
						<div mix={css({ marginBlock: px(4) })}>
							<Tabs
								label={t("cheats.forge.parts")}
								sections={FORGE_PARTS.map((name) => ({
									id: name,
									name: t(`cheats.forge.${name}`),
								}))}
								value={part}
							/>
						</div>
						<div
							key={part}
							mix={css({
								display: "grid",
								gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr)",
								gap: px(8),
								blockSize: HEIGHT,
								[NARROW]: {
									gridTemplateColumns: "minmax(0, 1fr)",
									gridTemplateRows: "minmax(0, 1fr) auto",
									gap: px(2),
								},
							})}
						>
							<div
								data-grid
								mix={css({
									overflowY: "auto",
									overscrollBehavior: "contain",
									touchAction: "pan-y",
									scrollbarWidth: "none",
								})}
							>
								{groups.map((group) => (
									<section key={group.id} mix={css({ marginBlockEnd: px(4) })}>
										<h3
											mix={css({
												margin: "0",
												font: "inherit",
												color: INK.quiet,
												"&::first-letter": { textTransform: "uppercase" },
											})}
										>
											{group.name}
										</h3>
										<div
											style={{ "--columns": `repeat(auto-fill, var(--place, ${px(FRAME.size)}))` }}
											mix={css({ padding: px(1), "& > div": { gap: px(2) } })}
										>
											<Menu>
												{group.entries.map((entry) => (
													<div
														key={entry.id}
														style={{ opacity: entry.isHad ? "0.45" : "1" }}
														mix={css({ display: "grid", scrollMarginBlockStart: px(14) })}
													>
														<Slot
															id={entry.id}
															autofocus={entry.id === chosen}
															label={`${entry.name}. ${t(`items.rarities.${entry.rarity}`)}.${
																entry.isHad ? ` ${t("cheats.forge.had")}.` : ""
															}`}
															foot={null}
														>
															<Framed icon={entry.icon} rarity={entry.rarity} />
														</Slot>
													</div>
												))}
											</Menu>
										</div>
									</section>
								))}
								<More />
							</div>
							<div
								key={chosen}
								mix={css({
									overflowY: "auto",
									overscrollBehavior: "contain",
									touchAction: "pan-y",
									scrollbarWidth: "none",
									[NARROW]: { display: "none" },
								})}
							>
								<PieceCard t={t} piece={piece} gear={gear} />
								{isHad ? (
									<p mix={css({ margin: `${px(3)} 0 0`, color: INK.gold })}>{t("cheats.had")}</p>
								) : null}
								<More />
							</div>
							<p
								aria-hidden="true"
								mix={css({
									display: "none",
									margin: "0",
									color: "#ffffff",
									[NARROW]: { display: "block" },
								})}
							>
								{sheetOfMade(t, gear, piece).name}
							</p>
						</div>
						<div mix={css({ marginInline: px(-4), marginBlockStart: px(3) })}>
							<Menu>
								<Choice intent="back">{t("cheats.back")}</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

namespace Picks {
	export interface Props {
		title: string;
		children: RemixNode;
	}
}

/** Some of the choices about a piece under what they change, two in each row. */
function Picks(handle: Handle<Picks.Props>) {
	return () => (
		<section
			aria-label={handle.props.title}
			mix={css({ marginBlockStart: px(2), "--columns": "repeat(2, minmax(0, 1fr))" })}
		>
			<p mix={css({ margin: `0 ${px(4)}`, color: INK.quiet })}>{handle.props.title}</p>
			<Menu>{handle.props.children}</Menu>
		</section>
	);
}

/** What can be chosen about the piece in sight. */
export interface ForgeChoices {
	level: number;
	material: Material | null;
	materials: ReadonlyArray<Material>;
	/** What only a piece to measure lets choose, or null for one with a name. */
	craft: {
		request: CommissionRequest;
		rarities: ReadonlyArray<Rarity>;
		effects: ReadonlyArray<EffectId>;
	} | null;
}

namespace PieceWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		piece: Equipment;
		gear: Gear;
		choices: ForgeChoices;
		bag: { count: number; most: number };
		/** Why it cannot be made now, or null when it can. */
		refusal: Refusal | null;
	}
}

/** Shows a piece as it would be made, with everything that can be chosen about it. */
export function PieceWindow(handle: Handle<PieceWindow.Props>) {
	return () => {
		let { bag, choices, gear, id, piece, refusal, t } = handle.props;
		let { craft, level, material, materials } = choices;
		let leavesToLuck = craft !== null && craft.request.chosen.length < craft.request.properties;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div
						data-grid
						style={{ "--told": craft === null ? "4fr" : "3fr" }}
						mix={css({
							display: "grid",
							gridTemplateColumns: "minmax(0, var(--told)) minmax(0, 3fr)",
							columnGap: px(10),
							inlineSize: atMost(400),
							[TALL]: { gridTemplateColumns: "minmax(0, 1fr)", inlineSize: atMost(250) },
							[NARROW]: { gridTemplateColumns: "minmax(0, 1fr)", inlineSize: atMost(206) },
						})}
					>
						<div
							mix={css({
								alignSelf: "start",
								[SIDEWAYS]: { display: "flex", flexDirection: "column", maxBlockSize: WHOLE },
							})}
						>
							<div
								mix={css({
									display: "flex",
									flexWrap: "wrap",
									justifyContent: "space-between",
									columnGap: px(8),
									marginBlockEnd: px(4),
								})}
							>
								<Heading id={`${id}-title`}>{t("cheats.forge.title")}</Heading>
								<span mix={css({ color: "#ffffff" })}>{t("cheats.forge.bag", bag)}</span>
							</div>
							<div
								mix={css({
									minBlockSize: "7lh",
									[SIDEWAYS]: { ...LIST, minBlockSize: "0", flex: "0 1 auto" },
								})}
							>
								<PieceCard t={t} piece={piece} gear={gear} />
								<More />
							</div>
							<div
								mix={css({
									flex: "none",
									marginInline: px(-4),
									marginBlockStart: px(3),
									[SIDEWAYS]: { "--columns": "repeat(2, minmax(0, 1fr))", marginBlockStart: "0" },
								})}
							>
								<Menu>
									<Choice intent="cheat-forge-make" isIdle={refusal !== null} autofocus>
										{t("cheats.forge.make")}
									</Choice>
									<Choice closes={id}>{t("cheats.back")}</Choice>
								</Menu>
							</div>
							<p
								role="status"
								mix={css({
									margin: `${px(2)} 0 0`,
									color: INK.gold,
									"&:empty": { display: "none" },
								})}
							>
								{refusal === null ? null : t(`cheats.${refusal}`)}
							</p>
							<p
								mix={css({
									margin: `${px(2)} 0 0`,
									color: INK.quiet,
									"&:empty": { display: "none" },
								})}
							>
								{leavesToLuck ? t("cheats.forge.luck") : null}
							</p>
						</div>
						<div mix={css({ marginInline: px(-4), [SIDEWAYS]: { ...LIST, maxBlockSize: WHOLE } })}>
							<div
								mix={css({
									display: "grid",
									gridTemplateColumns: "auto minmax(0, 1fr)",
									alignItems: "center",
								})}
							>
								<Value>{t("cheats.forge.floor", { floor: level })}</Value>
								<Steps>
									{STEPS.floor.map((by) => (
										<Step
											key={by}
											intent={`cheat-forge-by-${by}`}
											label={t(by < 0 ? "cheats.floor.less" : "cheats.floor.more", {
												count: Math.abs(by),
											})}
										>
											{signed(by)}
										</Step>
									))}
								</Steps>
							</div>
							{materials.length === 0 ? null : (
								<Picks title={t("cheats.forge.material")}>
									{materials.map((one) => (
										<Switch
											key={one}
											intent={`cheat-material-${one}`}
											isOn={one === material}
											isPick
										>
											{t(`items.stuffs.${one}`)}
										</Switch>
									))}
								</Picks>
							)}
							{craft === null ? null : (
								<>
									<Picks title={t("cheats.forge.rarity")}>
										{craft.rarities.map((one) => (
											<Switch
												key={one}
												intent={`cheat-rarity-${one}`}
												isOn={one === rarityOf(craft.request.properties)}
												isPick
											>
												{t(`items.rarities.${one}`)}
											</Switch>
										))}
									</Picks>
									{craft.request.properties === 0 ? (
										<p mix={css({ margin: `${px(3)} ${px(4)} 0`, color: INK.quiet })}>
											{t("cheats.forge.plain")}
										</p>
									) : (
										<>
											<Picks
												title={t("cheats.forge.effects", {
													count: craft.request.chosen.length,
													most: craft.request.properties,
												})}
											>
												{craft.effects.map((one) => (
													<Switch
														key={one}
														intent={`cheat-effect-${one}`}
														isOn={craft.request.chosen.includes(one)}
													>
														{t(`items.effects.${one}`)}
													</Switch>
												))}
											</Picks>
										</>
									)}
								</>
							)}
							<More />
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
