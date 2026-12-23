/**
 * The page of the character, which a paused game shows: who they are and what they are good at, how
 * far the playthrough has come, and what to do next.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Dye } from "~/app/services/game/look";
import type { Progress } from "~/app/services/game/types";
import type { HeroPictures } from "~/resources/art/artwork";
import type { Grid, Palette } from "~/resources/art/sprite";

import { GEAR_KINDS, isHeavy } from "~/app/services/game/gear";
import { ATTRIBUTES, letterFor } from "~/app/services/game/progress";
import { standingOf } from "~/app/services/game/reputation";
import { atMost, NARROW } from "~/app/services/play/page";
import { gearName, iconOf, jobName, jobProgress } from "~/app/services/play/trade-offers";

import { Condition } from "./condition";
import { Figure } from "./figure";
import { GameDialog } from "./game-dialog";
import { ItemIcon } from "./item-icon";
import { Choice, Menu } from "./menu";
import { Muted } from "./muted";
import { Heading, INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** The colors of the small drawings beside the numbers. */
const PAINT: Palette = {
	o: "#0a0818",
	w: "#ffffff",
	y: "#ffdf6a",
	a: "#e09838",
	c: "#8fe8ff",
	b: "#3a9ae0",
	d: "#2458a8",
	s: "#c8c4e4",
	g: "#8d88b8",
	m: "#5c5888",
};

const SUN: Grid = [
	"....yy....",
	".y......y.",
	"...ooooo..",
	"..oywwyo..",
	"y.owyyyo.y",
	"y.oyyyao.y",
	"..oyyaao..",
	"...oooo...",
	".y......y.",
	"....yy....",
];

const CRYSTAL: Grid = [
	"....oo....",
	"...owco...",
	"..owccbo..",
	"..owccbo..",
	"..occbbo..",
	"..occbbo..",
	"..ocbbdo..",
	"..ocbbdo..",
	"...obdo...",
	"....oo....",
];

const COIN: Grid = [
	"..........",
	"...oooo...",
	"..oywwyo..",
	".oywyyyao.",
	".oywyayao.",
	".oywyayao.",
	".oyyyayao.",
	"..oyaaao..",
	"...oooo...",
	"..........",
];

const STAIRS: Grid = [
	"oooo......",
	"osso......",
	"oggooo....",
	"ommsso....",
	"ommggooo..",
	"ommmmsso..",
	"ommmmggooo",
	"ommmmmmsso",
	"ommmmmmggo",
	"oooooooooo",
];

/** An arrow up, beside an attribute the statue has something new to write about. */
const RISE: Grid = ["...o...", "..owo..", ".owgdo.", "owggddo", "ooggdoo", ".oggdo.", ".ooooo."];

const RISE_PAINT: Palette = { o: "#0a0818", w: "#f0ffd8", g: "#a0f070", d: "#48a848" };

namespace Tally {
	export interface Props {
		icon: Grid;
		name: string;
		value: number;
	}
}

/** One number of the playthrough, with its drawing. */
function Tally(handle: Handle<Tally.Props>) {
	return () => {
		let { icon, name, value } = handle.props;
		return (
			<div mix={css({ display: "flex", gap: px(8) })}>
				<dt
					mix={css({
						display: "flex",
						flex: "1 0 auto",
						gap: px(5),
						color: INK.quiet,
						whiteSpace: "nowrap",
					})}
				>
					<span mix={css({ flex: "none", paddingBlock: px(1) })}>
						<PixelIcon grid={icon} palette={PAINT} />
					</span>
					{name}
				</dt>
				<dd mix={css({ margin: "0", color: "#ffffff" })}>{value}</dd>
			</div>
		);
	};
}

/** How heavy the armor worn is, in a word, or null without one. */
function weightName(t: I18n["t"], { gear }: Progress): string | null {
	if (gear.armor === null) return null;
	return t(isHeavy(gear.armor.material) ? "gear.heavy" : "gear.light");
}

namespace GearList {
	export interface Props {
		t: I18n["t"];
		progress: Progress;
		/** The dye of the armor worn. */
		paint: Dye | null;
	}
}

/** What the character wears, with how much each piece still holds and how heavy the armor is. */
function GearList(handle: Handle<GearList.Props>) {
	return () => {
		let { paint, progress, t } = handle.props;
		return (
			<ul
				aria-label={t("gear.title")}
				mix={css({
					display: "flex",
					justifyContent: "space-between",
					gap: px(6),
					[NARROW]: { flexWrap: "wrap", rowGap: px(8), inlineSize: atMost(206) },
					margin: "0",
					padding: "0",
					listStyle: "none",
				})}
			>
				{GEAR_KINDS.map((kind) => {
					let piece = progress.gear[kind];
					return (
						<li key={kind} mix={css({ display: "flex", gap: px(4), inlineSize: px(90) })}>
							{piece === null ? null : (
								<ItemIcon item={iconOf(kind, piece.material)} paint={paint} />
							)}
							<div mix={css({ display: "grid", gap: px(2), color: INK.quiet })}>
								{piece === null ? t(`gear.lost.${kind}`) : gearName(t, kind, piece.material)}
								{piece === null ? null : (
									<span
										mix={css({
											display: "flex",
											alignItems: "center",
											gap: px(5),
											blockSize: "1lh",
										})}
									>
										<Condition t={t} value={piece.condition} />
										{kind === "armor" ? weightName(t, progress) : null}
									</span>
								)}
							</div>
						</li>
					);
				})}
			</ul>
		);
	};
}

namespace Fact {
	export interface Props {
		name: string;
		children: RemixNode;
	}
}

/** One thing about the character, told in words. */
function Fact(handle: Handle<Fact.Props>) {
	return () => (
		<div mix={css({ display: "flex", gap: px(5) })}>
			<dt mix={css({ color: INK.quiet })}>{handle.props.name}</dt>
			<dd mix={css({ margin: "0", color: "#ffffff" })}>{handle.props.children}</dd>
		</div>
	);
}

/** The job taken from the Guild, with how much of it is done and its last day. */
function jobText(t: I18n["t"], { jobs: { taken } }: Progress): string {
	if (taken === null) return t("menu.noJob");
	return t("menu.jobDue", {
		name: jobName(t, taken.goal),
		progress: jobProgress(t, taken),
		day: taken.due,
	});
}

namespace Standing {
	export interface Props {
		t: I18n["t"];
		progress: Progress;
		isTouch: boolean;
	}
}

/** The god, the reputation and the job, as wide as the panel they go in. */
function Standing(handle: Handle<Standing.Props>) {
	return () => {
		let { isTouch, progress, t } = handle.props;
		return (
			<dl
				style={{ "--wide": atMost(isTouch ? 172 : 282), "--above": px(isTouch ? 3 : 6) }}
				mix={css({
					display: "flex",
					flexWrap: "wrap",
					gap: `${px(1)} ${px(14)}`,
					inlineSize: "var(--wide)",
					margin: "var(--above) 0 0",
					[NARROW]: { inlineSize: atMost(206) },
				})}
			>
				<Fact name={t("menu.god")}>
					{progress.god === null ? t("menu.noGod") : t(`gods.${progress.god}.name`)}
				</Fact>
				<Fact name={t("standing.label")}>{t(`standing.${standingOf(progress.reputation)}`)}</Fact>
				<Fact name={t("menu.job")}>{jobText(t, progress)}</Fact>
			</dl>
		);
	};
}

namespace PauseMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		progress: Progress;
		/** Whether fingers play, whose tall rows leave room beside them for the rest. */
		isTouch: boolean;
		/** Whether the player has the volume at zero. */
		muted: boolean;
		/** The character as it looks now, or null until it is drawn. */
		pictures: HeroPictures | null;
		/** The dye of the armor worn. */
		paint: Dye | null;
		/** The id of the options, which open over this menu. */
		optionsId: string;
		/** The id of the question asked before leaving, or null when leaving loses nothing. */
		leaveId: string | null;
	}
}

/** Shows the menu. The page listens to its bubbling `click` events. */
export function PauseMenu(handle: Handle<PauseMenu.Props>) {
	return () => {
		let { id, isTouch, leaveId, muted, optionsId, paint, pictures, progress, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<div mix={css({ display: "flex", gap: px(2), [NARROW]: { flexDirection: "column" } })}>
					<Panel>
						<div mix={css({ display: "flex", gap: px(10) })}>
							<div
								mix={css({
									display: "grid",
									alignContent: "center",
									inlineSize: px(80),
									blockSize: px(124),
									background: INK.well,
									boxShadow: `inset ${px(1)} ${px(1)} 0 ${INK.seam}, inset ${px(-1)} ${px(-1)} 0 ${INK.row}`,
								})}
							>
								{pictures === null ? null : <Figure pictures={pictures} scale={2} />}
							</div>
							<div mix={css({ inlineSize: px(82) })}>
								<Heading>{t("attributes.title")}</Heading>
								<dl mix={css({ display: "grid", gap: px(8), margin: `${px(10)} 0 0` })}>
									{ATTRIBUTES.map((name) => (
										<div key={name} mix={css({ display: "flex" })}>
											<dt mix={css({ inlineSize: px(63), color: INK.quiet })}>
												{t(`attributes.${name}`)}
											</dt>
											<dd mix={css({ display: "flex", gap: px(5), margin: "0", color: "#ffffff" })}>
												<span mix={css({ inlineSize: px(6) })}>
													{letterFor(progress.attributes[name])}
												</span>
												{progress.pending[name] >= 1 ? (
													<span mix={css({ paddingBlockStart: px(3) })}>
														<PixelIcon
															grid={RISE}
															palette={RISE_PAINT}
															label={t("attributes.pending")}
														/>
													</span>
												) : null}
											</dd>
										</div>
									))}
								</dl>
							</div>
						</div>
						{isTouch ? <Standing t={t} progress={progress} isTouch /> : null}
					</Panel>
					<div
						mix={css({
							display: "grid",
							gap: px(2),
							alignContent: "space-between",
							[NARROW]: { order: "-1" },
						})}
					>
						<Panel>
							<div mix={css({ marginInline: px(-4) })}>
								<div mix={css({ padding: `0 ${px(4)} ${px(4)}` })}>
									<Heading id={`${id}-title`}>{t("menu.title")}</Heading>
								</div>
								<Menu>
									<Choice intent="resume" autofocus>
										{t("menu.resume")}
									</Choice>
									<Choice opens={optionsId}>
										{t("options.title")}
										{muted ? <Muted label={t("options.muted")} /> : null}
									</Choice>
									{leaveId === null ? (
										<Choice intent="leave">{t("menu.leave")}</Choice>
									) : (
										<Choice opens={leaveId}>{t("menu.leave")}</Choice>
									)}
								</Menu>
							</div>
						</Panel>
						<Panel>
							<dl mix={css({ margin: "0" })}>
								<Tally icon={SUN} name={t("menu.day")} value={progress.day} />
								<Tally icon={COIN} name={t("trade.coins")} value={progress.coins} />
								<Tally icon={CRYSTAL} name={t("menu.crystals")} value={progress.crystals} />
								<Tally icon={STAIRS} name={t("menu.deepest")} value={progress.deepest} />
							</dl>
						</Panel>
					</div>
				</div>
				<Panel>
					<GearList t={t} progress={progress} paint={paint} />
					{isTouch ? null : <Standing t={t} progress={progress} isTouch={false} />}
				</Panel>
			</GameDialog>
		);
	};
}
