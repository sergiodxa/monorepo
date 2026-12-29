/**
 * The bestiary: every kind of foe by the place it is from, with the page of the one under the pointer
 * beside the list, or in a window of its own on an upright phone, and the foes with a name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { css } from "remix/component";

import type {
	BestiaryEntry,
	BestiaryGroup,
	KindPage,
	NamedEntry,
} from "~/app/services/play/bestiary-words";
import type { GuidePart } from "~/app/services/play/field-guide";

import { kindName } from "~/app/services/play/bestiary-words";
import { GUIDE_PARTS } from "~/app/services/play/field-guide";
import { atMost, NARROW, SAFE, SIDEWAYS } from "~/app/services/play/page";
import { VERDICT_COLORS } from "~/app/services/play/verdicts";

import { FoeImage } from "./foe-image";
import { GameDialog } from "./game-dialog";
import { Choice, Menu, Pointer } from "./menu";
import { More } from "./more";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";
import { Tabs } from "./tabs";

/** The side of the place of a kind in the list. */
const PLACE = 26;

/** What the window takes besides its list: the frame, the title, the parts and the way out. */
const AROUND = 84;

/** How tall the list and the page beside it are. */
const HEIGHT = `min(${px(168)}, calc(100dvh - ${SAFE.top} - ${SAFE.bottom} - ${px(AROUND)} - var(--finger, 0px) * 2))`;

namespace KindDetails {
	export interface Props {
		page: KindPage;
		/** The id of its name, for a window it gives its name to. */
		titleId?: string;
	}
}

/** The page of a kind: its drawing, its name and what is known of it. */
export function KindDetails(handle: Handle<KindDetails.Props>) {
	return () => {
		let { page, titleId } = handle.props;
		let { about, beaten, known, left, name, nature, rumors, species, spots } = page;
		return (
			<div mix={css({ display: "grid", gap: px(3) })}>
				<div
					mix={css({
						display: "grid",
						justifyItems: "center",
						paddingBlock: px(4),
						background: INK.well,
					})}
				>
					<FoeImage
						key={species}
						species={species}
						width={92}
						height={48}
						most={2}
						isShadow={known === "unknown"}
						isAlive={known !== "unknown"}
					/>
				</div>
				<h3 id={titleId} mix={css({ margin: "0", font: "inherit", color: INK.gold })}>
					{name}
				</h3>
				<p mix={css({ margin: "0" })}>{about.join(" ")}</p>
				{beaten === null ? null : <p mix={css({ margin: "0", color: "#ffffff" })}>{beaten}</p>}
				{spots.map(({ isKnown, text }) => (
					<p
						key={text}
						style={{ color: isKnown ? INK.gold : INK.quiet }}
						mix={css({ margin: "0" })}
					>
						{text}
					</p>
				))}
				{nature.length === 0 ? null : (
					<ul mix={css({ margin: "0", padding: "0", listStyle: "none" })}>
						{nature.map(({ note, text, verdict }) => (
							<li key={text}>
								<span style={{ color: VERDICT_COLORS[verdict] }}>{text}</span>
								{note === null ? null : <span mix={css({ color: INK.quiet })}>{` (${note})`}</span>}
							</li>
						))}
					</ul>
				)}
				{rumors.length === 0 ? null : (
					<ul mix={css({ margin: "0", padding: "0", listStyle: "none", color: INK.quiet })}>
						{rumors.map(({ text, wrong }) => (
							<li key={`${text}${wrong ?? ""}`}>
								{text}
								{wrong === null ? null : (
									<>
										{" "}
										<s>{wrong}</s>
									</>
								)}
							</li>
						))}
					</ul>
				)}
				{left === null ? null : <p mix={css({ margin: "0", color: INK.quiet })}>{left}</p>}
			</div>
		);
	};
}

/** The frame of a kind whose weak points are known: gold for every depth it fell at, and bronze for some. */
const SPOTS_FRAMES = { all: "#e8c870", some: "#8a5c34", none: "transparent" } as const;

namespace KindPlace {
	export interface Props {
		t: I18n["t"];
		entry: BestiaryEntry;
		/** Whether its page is the one that shows. */
		isChosen: boolean;
		autofocus: boolean;
	}
}

/** The place of a kind in the list: its drawing, or its shape while nobody knows it. */
function KindPlace(handle: Handle<KindPlace.Props>) {
	return () => {
		let { autofocus, entry, isChosen, t } = handle.props;
		let { known, species, spots } = entry;
		let name = known === "unknown" ? t("bestiary.unknown") : kindName(t, species);
		return (
			<button
				type="button"
				name="intent"
				value="bestiary-page"
				data-species={species}
				autofocus={autofocus}
				aria-label={spots === "none" ? name : `${name}. ${t(`bestiary.spots.${spots}`)}`}
				aria-current={isChosen ? "true" : undefined}
				style={{ boxShadow: `inset 0 0 0 ${px(1)} ${SPOTS_FRAMES[spots]}` }}
				mix={css({
					display: "grid",
					placeItems: "center",
					boxSizing: "border-box",
					inlineSize: px(PLACE),
					blockSize: px(PLACE),
					margin: "0",
					padding: "0",
					border: "0",
					background: INK.well,
					cursor: "pointer",
					scrollMarginBlockStart: px(14),
					"&[aria-current]": { background: INK.row },
					"&:focus": {
						zIndex: "1",
						outline: `${px(1)} solid #ffffff`,
						outlineOffset: "0",
						background: INK.row,
					},
				})}
			>
				<FoeImage
					species={species}
					width={PLACE - 4}
					height={PLACE - 4}
					isShadow={known === "unknown"}
				/>
			</button>
		);
	};
}

namespace KindGroup {
	export interface Props {
		t: I18n["t"];
		group: BestiaryGroup;
		chosen: string | null;
		/** The kind the pointer starts on. */
		first: string | null;
	}
}

/** The kinds of one place under its name, with how many of them were met. */
function KindGroup(handle: Handle<KindGroup.Props>) {
	return () => {
		let { chosen, first, group, t } = handle.props;
		let { entries, name } = group;
		let count = entries.filter(({ known }) => known === "met").length;
		return (
			<section mix={css({ marginBlockEnd: px(6) })}>
				<div
					mix={css({
						display: "flex",
						justifyContent: "space-between",
						gap: px(6),
						color: INK.quiet,
					})}
				>
					<h3 mix={css({ margin: "0", font: "inherit", color: INK.text })}>{name}</h3>
					<span mix={css({ whiteSpace: "nowrap" })}>
						{t("bestiary.count", { count, all: entries.length })}
					</span>
				</div>
				<div
					style={{ "--columns": `repeat(auto-fill, ${px(PLACE)})` }}
					mix={css({ padding: px(1), "& > div": { gap: px(2) } })}
				>
					<Menu>
						{entries.map((entry) => (
							<KindPlace
								key={entry.species}
								t={t}
								entry={entry}
								isChosen={entry.species === chosen}
								autofocus={entry.species === first}
							/>
						))}
					</Menu>
				</div>
			</section>
		);
	};
}

namespace NamedRow {
	export interface Props {
		foe: NamedEntry;
	}
}

/** A foe with a name, which opens the page of its kind. */
function NamedRow(handle: Handle<NamedRow.Props>) {
	return () => {
		let { about, name, species, story, title } = handle.props.foe;
		return (
			<button
				type="button"
				name="intent"
				value="bestiary-kind"
				data-species={species}
				mix={css({
					display: "flex",
					gap: px(4),
					margin: "0",
					padding: `${px(3)} ${px(4)}`,
					border: "0",
					background: "none",
					color: INK.text,
					textAlign: "start",
					cursor: "pointer",
					"&:focus": { outline: "none", background: INK.row },
					"&:focus > [data-pointer]": { visibility: "visible" },
				})}
			>
				<Pointer />
				<FoeImage species={species} width={28} height={28} />
				<span mix={css({ display: "grid", flex: "1", minInlineSize: "0" })}>
					<span mix={css({ color: INK.gold })}>{name}</span>
					{title === null ? null : <span>{title}</span>}
					<span mix={css({ color: INK.quiet })}>{about}</span>
					<span>{story}</span>
				</span>
			</button>
		);
	};
}

namespace NamedList {
	export interface Props {
		title: string;
		/** What it says with nobody in it. */
		none: string;
		foes: ReadonlyArray<NamedEntry>;
	}
}

/** The foes with a name that wait, or the ones that fell. */
function NamedList(handle: Handle<NamedList.Props>) {
	return () => {
		let { foes, none, title } = handle.props;
		return (
			<section mix={css({ marginBlockEnd: px(6) })}>
				<h3 mix={css({ margin: `0 ${px(4)}`, font: "inherit", color: "#ffffff" })}>{title}</h3>
				{foes.length === 0 ? (
					<p mix={css({ margin: `0 ${px(4)}`, color: INK.quiet })}>{none}</p>
				) : (
					<Menu>
						{foes.map((foe) => (
							<NamedRow key={foe.id} foe={foe} />
						))}
					</Menu>
				)}
			</section>
		);
	};
}

namespace BestiaryMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		part: GuidePart;
		count: { count: number; all: number };
		groups: ReadonlyArray<BestiaryGroup>;
		named: { waiting: ReadonlyArray<NamedEntry>; fallen: ReadonlyArray<NamedEntry> };
		/** The page beside the list, or null before anything was met. */
		page: KindPage | null;
	}
}

/** Shows the bestiary. The page listens to its bubbling `click`, `change` and `focusin` events. */
export function BestiaryMenu(handle: Handle<BestiaryMenu.Props>) {
	return () => {
		let { count, groups, id, named, page, part, t } = handle.props;
		let first = page?.species ?? groups[0]?.entries[0]?.species ?? null;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div
						mix={css({
							inlineSize: atMost(290),
							[NARROW]: { inlineSize: atMost(206) },
							[SIDEWAYS]: { inlineSize: atMost(400) },
						})}
					>
						<div mix={css({ display: "flex", justifyContent: "space-between", gap: px(8) })}>
							<Heading id={`${id}-title`}>{t("bestiary.title")}</Heading>
							<span mix={css({ color: "#ffffff" })}>{t("bestiary.count", count)}</span>
						</div>
						<div mix={css({ marginBlock: px(4) })}>
							<Tabs
								label={t("bestiary.parts")}
								sections={GUIDE_PARTS.map((name) => ({ id: name, name: t(`bestiary.${name}`) }))}
								value={part}
							/>
						</div>
						{part === "named" ? (
							<div
								key="named"
								mix={css({
									blockSize: HEIGHT,
									marginInline: px(-4),
									overflowY: "auto",
									overscrollBehavior: "contain",
									touchAction: "pan-y",
								})}
							>
								<NamedList
									title={t("bestiary.names.waiting")}
									none={t("bestiary.names.noneWaiting")}
									foes={named.waiting}
								/>
								<NamedList
									title={t("bestiary.names.fallen")}
									none={t("bestiary.names.noneFallen")}
									foes={named.fallen}
								/>
								<More />
							</div>
						) : (
							<div
								key="kinds"
								mix={css({
									display: "grid",
									gridTemplateColumns: `minmax(0, 1fr) ${px(118)}`,
									gap: px(8),
									blockSize: HEIGHT,
									[NARROW]: { gridTemplateColumns: "minmax(0, 1fr)" },
									[SIDEWAYS]: { gridTemplateColumns: `minmax(0, 1fr) ${px(160)}` },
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
										<KindGroup
											key={group.id}
											t={t}
											group={group}
											chosen={page?.species ?? null}
											first={first}
										/>
									))}
									<More />
								</div>
								<div
									key={page?.species ?? "none"}
									data-page
									mix={css({
										overflowY: "auto",
										overscrollBehavior: "contain",
										touchAction: "pan-y",
										scrollbarWidth: "none",
										[NARROW]: { display: "none" },
									})}
								>
									{page === null ? null : <KindDetails page={page} />}
									<More />
								</div>
							</div>
						)}
						<div mix={css({ marginInline: px(-4), marginBlockStart: px(3) })}>
							<Menu>
								<Choice intent="back">{t("bestiary.back")}</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}

namespace KindWindow {
	export interface Props {
		id: string;
		t: I18n["t"];
		page: KindPage | null;
	}
}

/** The page of a kind in a window of its own, for an upright phone and for whatever names a foe elsewhere. */
export function KindWindow(handle: Handle<KindWindow.Props>) {
	return () => {
		let { id, page, t } = handle.props;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(190), [SIDEWAYS]: { inlineSize: atMost(300) } })}>
						{page === null ? null : <KindDetails page={page} titleId={`${id}-title`} />}
						<div mix={css({ marginInline: px(-4), marginBlockStart: px(5) })}>
							<Menu>
								<Choice closes={id} autofocus>
									{t("bestiary.back")}
								</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
