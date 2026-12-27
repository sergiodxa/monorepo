/**
 * The windows of the cheats that need to know more: which floor, which attribute, which god, and which
 * spell with its level and its place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { SpellId } from "~/app/services/game/magic/spells";
import type { Progress } from "~/app/services/game/types";

import { levelOf } from "~/app/services/game/growth/layers";
import { SPELL_RANKS, SPELLBOOK, SPELLS } from "~/app/services/game/magic/spells";
import { ATTRIBUTES, letterFor } from "~/app/services/game/progress";
import { GODS } from "~/app/services/game/types";
import { DEPTHS } from "~/app/services/game/world/balance";
import { spellName } from "~/app/services/play/magic-texts";
import { atMost, NARROW, SIDEWAYS } from "~/app/services/play/page";

import { Step, Steps, Switch } from "./cheat-buttons";
import { GameDialog } from "./game-dialog";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** How far each step moves the floor, and the level of a spell. */
export const STEPS = { floor: [-10, -1, 1, 10], level: [-5, -1, 1, 5] } as const;

/** The floors a step goes straight to: the start, each guardian's, and the first of the Abyss. */
export const LANDMARKS = [1, 15, 30, 45, 60, DEPTHS.last, DEPTHS.last + 1] as const;

/** A step as it is written, with its sign. */
function signed(by: number): string {
	return by > 0 ? `+${by}` : `−${-by}`;
}

namespace Window {
	export interface Props {
		id: string;
		title: string;
		back: string;
		/** How wide it is, in pixels of the game. */
		width: number;
		/** How wide it is on a phone held sideways, when it lays itself out in two columns there. */
		sideways?: number;
		children: RemixNode;
	}
}

/** One of the windows, with its name above and the way back below. */
function Window(handle: Handle<Window.Props>) {
	return () => {
		let { back, children, id, sideways, title, width } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div
						data-grid
						style={{ "--width": atMost(width), "--sideways": atMost(sideways ?? width) }}
						mix={css({
							inlineSize: "var(--width)",
							marginInline: px(-4),
							[SIDEWAYS]: { inlineSize: "var(--sideways)" },
						})}
					>
						<div mix={css({ padding: `0 ${px(4)} ${px(4)}` })}>
							<Heading id={`${id}-title`}>{title}</Heading>
						</div>
						{children}
						<div mix={css({ marginBlockStart: px(5) })}>
							<Menu>
								<Choice closes={id}>{back}</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

namespace Value {
	export interface Props {
		children: RemixNode;
	}
}

/** The number the steps under it move. */
function Value(handle: Handle<Value.Props>) {
	return () => (
		<p role="status" mix={css({ margin: `${px(2)} ${px(4)}`, color: "#ffffff" })}>
			{handle.props.children}
		</p>
	);
}

namespace FloorWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** The floor picked, and the name of the place it is. */
		floor: number;
		place: string;
	}
}

/** Picks a floor and goes to it. */
export function FloorWindow(handle: Handle<FloorWindow.Props>) {
	return () => {
		let { floor, id, place, t } = handle.props;
		return (
			<Window id={id} title={t("cheats.floor.title")} back={t("cheats.back")} width={190}>
				<Value>
					{t("cheats.floor.pick", { floor })}
					<br />
					{place}
				</Value>
				<Menu>
					<Choice intent="cheat-floor" autofocus>
						{t("cheats.floor.go")}
					</Choice>
				</Menu>
				<Steps>
					{STEPS.floor.map((by) => (
						<Step
							key={by}
							intent={`cheat-floor-by-${by}`}
							label={t(by < 0 ? "cheats.floor.less" : "cheats.floor.more", { count: Math.abs(by) })}
						>
							{signed(by)}
						</Step>
					))}
				</Steps>
				<Steps>
					{LANDMARKS.map((landmark) => (
						<Step
							key={landmark}
							intent={`cheat-floor-at-${landmark}`}
							label={t("cheats.floor.pick", { floor: landmark })}
						>
							{landmark}
						</Step>
					))}
				</Steps>
			</Window>
		);
	};
}

namespace GrowthWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		progress: Progress;
	}
}

/** Raises the level, or the attributes of the one in progress, all at once or one by one. */
export function GrowthWindow(handle: Handle<GrowthWindow.Props>) {
	return () => {
		let { id, progress, t } = handle.props;
		return (
			<Window id={id} title={t("cheats.growth.title")} back={t("cheats.back")} width={170}>
				<Menu>
					<Choice intent="cheat-level" autofocus>
						{t("cheats.growth.level", { level: levelOf(progress.growth) + 1 })}
					</Choice>
					<Choice intent="cheat-attributes-next">{t("cheats.growth.next")}</Choice>
					<Choice intent="cheat-attributes-top">{t("cheats.growth.top")}</Choice>
					{ATTRIBUTES.map((name) => (
						<Choice key={name} intent={`cheat-attribute-${name}`}>
							{t("cheats.growth.raise", {
								attribute: t(`attributes.${name}`),
								letter: letterFor(progress.attributes[name]),
							})}
						</Choice>
					))}
				</Menu>
			</Window>
		);
	};
}

namespace GodWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		god: Progress["god"];
	}
}

/** Changes who the character worships, by any of the others. */
export function GodWindow(handle: Handle<GodWindow.Props>) {
	return () => {
		let { god, id, t } = handle.props;
		let others = GODS.filter((one) => one !== god);
		return (
			<Window
				id={id}
				title={t("cheats.god.title")}
				back={t("cheats.back")}
				width={200}
				sideways={360}
			>
				{god === null ? null : (
					<p mix={css({ margin: `0 ${px(4)} ${px(3)}` })}>
						{t("cheats.god.now", { god: t(`gods.${god}.name`) })}
					</p>
				)}
				<div
					mix={css({
						"--columns": "1fr 1fr",
						[SIDEWAYS]: { "--columns": "repeat(4, minmax(0, 1fr))" },
					})}
				>
					<Menu>
						{others.map((one, index) => (
							<Choice key={one} intent={`cheat-god-${one}`} autofocus={index === 0}>
								{t(`gods.${one}.name`)}
							</Choice>
						))}
					</Menu>
				</div>
			</Window>
		);
	};
}

namespace SpellsWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		/** The spell picked, and the level it would be learned at. */
		spell: SpellId;
		level: number;
		slots: Progress["magic"]["slots"];
	}
}

/** The column of a spell by its rank, with every rank side by side and with two in each row. */
function placeOf(spell: SpellId) {
	let rank = SPELL_RANKS.indexOf(SPELLBOOK[spell].rank);
	return { "--rank": rank + 1, "--half": (rank % 2) + 1 };
}

/**
 * Picks a spell and its level, and learns it in one of the places. Each branch is a row and each rank a
 * column, or two rows of two on a phone held upright. On one held sideways the list scrolls beside the
 * level and the places, which stay in sight.
 */
export function SpellsWindow(handle: Handle<SpellsWindow.Props>) {
	return () => {
		let { id, level, slots, spell, t } = handle.props;
		return (
			<Window
				id={id}
				title={t("cheats.spells.title")}
				back={t("cheats.back")}
				width={300}
				sideways={620}
			>
				<div
					mix={css({
						[SIDEWAYS]: {
							display: "grid",
							gridTemplateColumns: "minmax(0, 3fr) minmax(0, 1fr)",
							columnGap: px(8),
						},
					})}
				>
					<div
						mix={css({
							"--columns": `repeat(${SPELL_RANKS.length}, minmax(0, 1fr))`,
							[NARROW]: { "--columns": "repeat(2, minmax(0, 1fr))" },
						})}
					>
						<Menu>
							{SPELLS.map((one, index) => (
								<div
									key={one}
									mix={css({
										display: "grid",
										gridColumn: "var(--rank)",
										[NARROW]: { gridColumn: "var(--half)" },
									})}
									style={placeOf(one)}
								>
									<Switch
										intent={`cheat-spell-${one}`}
										isOn={one === spell}
										isPick
										autofocus={index === 0}
									>
										{spellName(t, one)}
									</Switch>
								</div>
							))}
						</Menu>
					</div>
					<div
						mix={css({
							[SIDEWAYS]: { position: "sticky", insetBlockStart: 0, alignSelf: "start" },
						})}
					>
						<Value>{t("cheats.spells.level", { level })}</Value>
						<Steps>
							{STEPS.level.map((by) => (
								<Step
									key={by}
									intent={`cheat-spell-by-${by}`}
									label={t(by < 0 ? "cheats.spells.less" : "cheats.spells.more", {
										count: Math.abs(by),
									})}
								>
									{signed(by)}
								</Step>
							))}
						</Steps>
						<p mix={css({ margin: `${px(5)} ${px(4)} ${px(1)}`, color: INK.faint })}>
							{t("cheats.spells.choose")}
						</p>
						<div
							mix={css({
								"--columns": "repeat(3, minmax(0, 1fr))",
								[NARROW]: { "--columns": "auto" },
								[SIDEWAYS]: { "--columns": "auto" },
							})}
						>
							<Menu>
								{slots.map((known, slot) => (
									<Choice key={slot} intent={`cheat-slot-${slot}`}>
										{t("cheats.spells.slot", {
											slot: slot + 1,
											spell:
												known === null
													? t("cheats.spells.empty")
													: t("cheats.spells.known", {
															spell: spellName(t, known.spell),
															level: known.level,
														}),
										})}
									</Choice>
								))}
							</Menu>
						</div>
					</div>
				</div>
			</Window>
		);
	};
}
