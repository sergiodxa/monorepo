/**
 * The page of how the character has grown, which opens over the pause: what the mission of their god
 * still needs, the letters of every level, and the skills with what they do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { GodId, Progress } from "~/app/services/game/types";
import type { Need } from "~/app/services/play/growth-words";
import type { Screen, ScreenProps } from "~/app/services/play/screen";
import type { Grid, Palette } from "~/resources/art/sprite";

import { levelOf } from "~/app/services/game/growth/layers";
import { isUnique } from "~/app/services/game/growth/uniques";
import { ATTRIBUTES, letterFor } from "~/app/services/game/progress";
import { needsOf } from "~/app/services/play/growth-words";
import { atMost } from "~/app/services/play/page";

import { EarnedLine } from "../earned-line";
import { GameDialog } from "../game-dialog";
import { Choice, Menu } from "../menu";
import { Heading, INK, Panel } from "../panel";
import { PixelIcon, px } from "../pixel-icon";

/** The dialog of the page, which the pause opens. */
export const GROWTH_ID = "growth-sheet";

/** A box still empty, and one with its mark. */
const BOX: Grid = ["ooooooo", "o.....o", "o.....o", "o.....o", "o.....o", "o.....o", "ooooooo"];
const MARKED: Grid = ["oooooog", "o....gg", "o...gg.", "gg.gg.o", "oggg..o", "o.g...o", "ooooooo"];
const BOX_PAINT: Palette = { o: INK.faint, g: INK.rise };

namespace Part {
	export interface Props {
		title: string;
		children: RemixNode;
	}
}

/** One part of the page, under its name. */
function Part(handle: Handle<Part.Props>) {
	return () => (
		<section mix={css({ marginBlockStart: px(6) })}>
			<h3 mix={css({ margin: "0", fontWeight: "inherit", color: INK.gold })}>
				{handle.props.title}
			</h3>
			{handle.props.children}
		</section>
	);
}

namespace NeedLine {
	export interface Props {
		need: Need;
	}
}

/** One thing the mission needs, with its box. */
function NeedLine(handle: Handle<NeedLine.Props>) {
	return () => {
		let { isDone, text } = handle.props.need;
		return (
			<li
				style={{ color: isDone ? INK.quiet : INK.text }}
				mix={css({ display: "flex", gap: px(5) })}
			>
				<span mix={css({ flex: "none", paddingBlockStart: px(3) })}>
					<PixelIcon grid={isDone ? MARKED : BOX} palette={BOX_PAINT} />
				</span>
				{text}
			</li>
		);
	};
}

namespace LetterTable {
	export interface Props {
		t: I18n["t"];
		progress: Progress;
	}
}

/** The letters of every level, one row each, with the one in progress first and brighter. */
function LetterTable(handle: Handle<LetterTable.Props>) {
	return () => {
		let { progress, t } = handle.props;
		let { attributes, growth } = progress;
		let level = levelOf(growth);
		let rows = [
			{ level, name: t("growth.level", { level }), layer: attributes },
			...growth.layers
				.map((layer, index) => ({
					level: index + 1,
					name: t("growth.past", { level: index + 1 }),
					layer,
				}))
				.reverse(),
		];
		return (
			<table mix={css({ inlineSize: "100%", borderCollapse: "collapse", textAlign: "start" })}>
				<thead>
					<tr>
						<td />
						{ATTRIBUTES.map((name) => (
							<th
								key={name}
								scope="col"
								mix={css({ padding: "0", fontWeight: "inherit", color: INK.quiet })}
							>
								<abbr title={t(`attributes.${name}`)} mix={css({ textDecoration: "none" })}>
									{t(`attributes.${name}`).slice(0, 3)}
								</abbr>
							</th>
						))}
					</tr>
				</thead>
				<tbody>
					{rows.map(({ layer, level: number, name }) => (
						<tr key={number} style={{ color: number === level ? "#ffffff" : INK.quiet }}>
							<th
								scope="row"
								mix={css({ padding: "0", fontWeight: "inherit", textAlign: "start" })}
							>
								{name}
							</th>
							{ATTRIBUTES.map((attribute) => (
								<td key={attribute} mix={css({ padding: "0", textAlign: "center" })}>
									{letterFor(layer[attribute])}
								</td>
							))}
						</tr>
					))}
				</tbody>
			</table>
		);
	};
}

namespace SkillList {
	export interface Props {
		t: I18n["t"];
		god: GodId | null;
		skills: Progress["growth"]["skills"];
	}
}

/**
 * The skills, the newest first, each one open. Their names take the focus, so the arrows and a gamepad
 * go down a list longer than the page.
 */
function SkillList(handle: Handle<SkillList.Props>) {
	return () => {
		let { god, skills, t } = handle.props;
		return [...skills].reverse().map(({ skill }) => (
			<details key={skill} open>
				<summary
					mix={css({
						display: "flex",
						alignItems: "center",
						minBlockSize: "var(--finger, 0px)",
						paddingInline: px(3),
						marginInline: px(-3),
						listStyle: "none",
						cursor: "pointer",
						scrollMarginBlock: px(26),
						"&::-webkit-details-marker": { display: "none" },
						"&:focus": { outline: "none", background: INK.row },
					})}
				>
					<span style={{ color: isUnique(skill) ? "#cdb8ff" : "#ffffff" }}>
						{t(`growth.names.${skill}.name`)}
					</span>
				</summary>
				<div mix={css({ margin: `0 0 ${px(3)}`, color: INK.quiet })}>
					{isUnique(skill) ? <EarnedLine t={t} god={god} skill={skill} /> : null}
					{t(`growth.names.${skill}.effect`)}
				</div>
			</details>
		));
	};
}

namespace GrowthSheet {
	export interface Props {
		id: string;
		t: I18n["t"];
		progress: Progress;
	}
}

/** Shows the page. */
export function GrowthSheet(handle: Handle<GrowthSheet.Props>) {
	return () => {
		let { id, progress, t } = handle.props;
		let { skills } = progress.growth;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(256) })}>
						<Heading id={`${id}-title`}>{t("growth.sheet")}</Heading>
						<div mix={css({ margin: `${px(3)} ${px(-4)} 0` })}>
							<Menu>
								<Choice closes={id} autofocus>
									{t("gods.back")}
								</Choice>
							</Menu>
						</div>
						<div mix={css({ marginBlockStart: px(4) })}>
							<LetterTable t={t} progress={progress} />
						</div>
						<Part title={t("growth.needs.title")}>
							<ul mix={css({ margin: "0", padding: "0", listStyle: "none" })}>
								{needsOf(t, progress).map((need) => (
									<NeedLine key={need.text} need={need} />
								))}
							</ul>
						</Part>
						<Part title={t("growth.skills")}>
							{skills.length === 0 ? (
								<p mix={css({ margin: "0", color: INK.quiet })}>{t("growth.noSkills")}</p>
							) : (
								<SkillList t={t} god={progress.god} skills={skills} />
							)}
						</Part>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

/** Shows how the character of the game in progress has grown. */
export function GrowthView(handle: Handle<ScreenProps>) {
	return () => {
		let { id, play } = handle.props;
		return <GrowthSheet id={id} t={play.t} progress={play.engine.progress} />;
	};
}

/** The page of the growth, always over the pause. */
export const GROWTH_SCREEN: Screen = { id: GROWTH_ID, View: GrowthView };
