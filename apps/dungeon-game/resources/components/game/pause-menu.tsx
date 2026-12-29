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

import type { Progress } from "~/app/services/game/types";
import type { Saved } from "~/app/services/play/saving";
import type { Arms, HeroPictures } from "~/resources/art/artwork";
import type { Grid, Palette } from "~/resources/art/sprite";

import { levelOf } from "~/app/services/game/growth/layers";
import { ATTRIBUTES, letterFor } from "~/app/services/game/progress";
import { standingOf } from "~/app/services/game/reputation";
import { atMost, NARROW } from "~/app/services/play/page";
import { jobName, jobProgress } from "~/app/services/play/trade-offers";

import { RISE, RISE_PAINT } from "./attribute-letters";
import { Figure } from "./figure";
import { GameDialog } from "./game-dialog";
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

namespace Tally {
	export interface Props {
		icon: Grid;
		name: string;
		value: number | string;
	}
}

/** One number of the playthrough, with its drawing. */
function Tally(handle: Handle<Tally.Props>) {
	return () => {
		let { icon, name, value } = handle.props;
		return (
			<div mix={css({ display: "flex", flex: "1 0 auto", minInlineSize: "38%", gap: px(5) })}>
				<dt
					mix={css({
						display: "flex",
						flex: "1 0 auto",
						gap: px(4),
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

/** The god, the reputation and the job, as wide as the panel they go in: with the character or alone. */
function Standing(handle: Handle<Standing.Props>) {
	return () => {
		let { isTouch, progress, t } = handle.props;
		return (
			<dl
				style={{ "--wide": atMost(isTouch ? 130 : 168), "--above": px(isTouch ? 6 : 5) }}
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

namespace Tallies {
	export interface Props {
		t: I18n["t"];
		progress: Progress;
	}
}

/** The numbers of the playthrough, two on each line so they take little of a short page. */
function Tallies(handle: Handle<Tallies.Props>) {
	return () => {
		let { progress, t } = handle.props;
		return (
			<dl
				mix={css({
					display: "flex",
					flexWrap: "wrap",
					columnGap: px(8),
					inlineSize: "0",
					minInlineSize: "100%",
					margin: "0",
				})}
			>
				<Tally icon={SUN} name={t("menu.day")} value={progress.day} />
				<Tally icon={STAIRS} name={t("menu.deepest")} value={progress.deepest} />
				<Tally
					icon={COIN}
					name={t("trade.coins")}
					value={t("amounts.whole", { count: progress.coins })}
				/>
				<Tally
					icon={CRYSTAL}
					name={t("menu.crystals")}
					value={t("amounts.whole", { count: progress.crystals })}
				/>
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
		/** The drawings of what its hands hold, once they are ready. */
		arms?: Arms | undefined;
		/** The id of the page of the growth, which opens over this menu. */
		growthId: string;
		/** The id of the options, which open over this menu. */
		optionsId: string;
		/** The id of the job and the favors, which open over this menu. */
		jobsId: string;
		/** The id of the journal, which opens over this menu too. */
		journalId: string;
		/** How the save the player asked for went, or null before they ask. */
		saved?: Saved | null;
		/** Whether the character is on a floor, whose map opens over this menu. */
		hasMap: boolean;
		/** The id of the spells, which open over this menu, or null while none is known. */
		spellsId?: string | null;
		/** The id of the letters, which open over this menu, or null while there are none. */
		lettersId?: string | null;
		/** How many letters wait to be read. */
		unread?: number;
		/** The id of the cheats, which open over this menu, or null until they are found. */
		cheatsId?: string | null;
		/** The id of the question asked before leaving, or null when leaving loses nothing. */
		leaveId: string | null;
	}
}

/**
 * Shows the menu, whole on every page but a phone's: the numbers go with the character, so the choices have
 * a column of their own. Its choices keep one order: the character, the world, the save, the options and the way out.
 * One with nothing to show leaves the rest as they were. The page listens to its bubbling
 * `click` events.
 */
export function PauseMenu(handle: Handle<PauseMenu.Props>) {
	return () => {
		let {
			cheatsId = null,
			growthId,
			hasMap,
			id,
			isTouch,
			jobsId,
			journalId,
			leaveId,
			lettersId = null,
			muted,
			optionsId,
			arms,
			pictures,
			progress,
			saved = null,
			spellsId = null,
			t,
			unread = 0,
		} = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<div mix={css({ display: "flex", gap: px(2), [NARROW]: { flexDirection: "column" } })}>
					<Panel>
						<div mix={css({ display: "flex", gap: px(6) })}>
							{isTouch ? null : (
								<div
									mix={css({
										display: "grid",
										alignContent: "center",
										inlineSize: px(80),
										blockSize: px(108),
										overflow: "hidden",
										background: INK.well,
										boxShadow: `inset ${px(1)} ${px(1)} 0 ${INK.seam}, inset ${px(-1)} ${px(-1)} 0 ${INK.row}`,
									})}
								>
									{pictures === null ? null : (
										<Figure
											pictures={pictures}
											held={arms && { arms, gear: progress.gear }}
											scale={2}
										/>
									)}
								</div>
							)}
							<div mix={css({ inlineSize: px(82) })}>
								<Heading>{t("growth.level", { level: levelOf(progress.growth) })}</Heading>
								<dl
									aria-label={t("attributes.title")}
									mix={css({ display: "grid", gap: px(6), margin: `${px(8)} 0 0` })}
								>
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
						<Standing t={t} progress={progress} isTouch={isTouch} />
						{isTouch ? null : (
							<div mix={css({ marginBlockStart: px(4) })}>
								<Tallies t={t} progress={progress} />
							</div>
						)}
					</Panel>
					<div
						style={{ "--spread": isTouch ? "space-between" : "normal" }}
						mix={css({
							display: "grid",
							gap: px(2),
							alignContent: "var(--spread)",
							[NARROW]: { order: "-1" },
						})}
					>
						<Panel>
							<div mix={css({ marginInline: px(-4) })}>
								<div mix={css({ paddingInline: px(4) })}>
									<Heading id={`${id}-title`}>{t("menu.title")}</Heading>
								</div>
								<div data-grid style={{ "--columns": isTouch ? "auto auto" : "auto" }}>
									<Menu>
										<Choice intent="resume" autofocus>
											{t("menu.resume")}
										</Choice>
										<Choice intent="inventory">{t("belongings.open")}</Choice>
										{spellsId === null ? null : (
											<Choice opens={spellsId}>{t("magic.title")}</Choice>
										)}
										<Choice opens={growthId}>{t("growth.sheet")}</Choice>
										{hasMap ? <Choice intent="map">{t("map.open")}</Choice> : null}
										<Choice opens={jobsId}>{t("jobs.page.open")}</Choice>
										<Choice opens={journalId}>{t("world.journal.open")}</Choice>
										<Choice intent="bestiary">{t("bestiary.title")}</Choice>
										{lettersId === null ? null : (
											<Choice opens={lettersId}>
												{t("economy.letters.title")}
												{unread === 0 ? null : (
													<span mix={css({ marginInlineStart: px(6), color: INK.gold })}>
														{t("economy.letters.unreadCount", { count: unread })}
													</span>
												)}
											</Choice>
										)}
										<Choice intent="save">{t("menu.save")}</Choice>
										<Choice opens={optionsId}>
											{t("options.title")}
											{muted ? <Muted label={t("options.muted")} /> : null}
										</Choice>
										{cheatsId === null ? null : (
											<Choice opens={cheatsId}>{t("cheats.title")}</Choice>
										)}
										{leaveId === null ? (
											<Choice intent="leave">{t("menu.leave")}</Choice>
										) : (
											<Choice opens={leaveId}>{t("menu.leave")}</Choice>
										)}
									</Menu>
								</div>
								<p
									role="status"
									mix={css({
										inlineSize: "0",
										minInlineSize: "100%",
										minBlockSize: "1lh",
										boxSizing: "border-box",
										margin: "0",
										paddingInline: px(4),
										color: INK.gold,
									})}
								>
									{saved === null ? null : t(`menu.saved.${saved}`)}
								</p>
							</div>
						</Panel>
						{isTouch ? (
							<Panel>
								<Tallies t={t} progress={progress} />
							</Panel>
						) : null}
					</div>
				</div>
			</GameDialog>
		);
	};
}
