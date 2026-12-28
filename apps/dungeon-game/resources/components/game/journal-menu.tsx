/**
 * The journal: every fragment of the story the character found and everything the Guild told them, each
 * closed under where it comes from. They are native disclosures, so every device opens them alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Goal } from "~/app/services/game/beginning";
import type { Rival } from "~/app/services/game/rivals/state";
import type { FoeSpecies, Progress } from "~/app/services/game/types";
import type { Stratum } from "~/app/services/game/world/types";
import type { Journal, StyleAhead } from "~/app/services/play/journal";

import { REQUESTS } from "~/app/services/game/requests/balance";
import { RIVALS } from "~/app/services/game/rivals/balance";
import { atMost, SAFE } from "~/app/services/play/page";
import { goalText, headwayText } from "~/app/services/play/requests";
import { calledText, rivalPage } from "~/app/services/play/rivals";
import { jobName, jobProgress, jobText } from "~/app/services/play/trade-offers";

import { FoeImage } from "./foe-image";
import { GameDialog } from "./game-dialog";
import { Choice, Menu, Pointer, POINTER_WIDTH } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { px } from "./pixel-icon";

/** What the window takes besides its pages: the frame, the title and the way out. */
const AROUND = 78;

namespace Page {
	export interface Props {
		/** Where it comes from. */
		from: string;
		/** The floor it was on, or its place in the list. */
		place: string;
		/** The kind of foe it is about, which shows beside the text and opens its page. */
		foe?: { species: FoeSpecies; open: string };
		children: RemixNode;
	}
}

/** One page, which closes when another one opens. */
function Page(handle: Handle<Page.Props>) {
	return () => {
		let { children, foe, from, place } = handle.props;
		return (
			<details name="journal">
				<summary
					mix={css({
						display: "flex",
						alignItems: "center",
						minBlockSize: "var(--finger, 0px)",
						padding: `${px(1)} ${px(4)}`,
						color: INK.quiet,
						listStyle: "none",
						cursor: "pointer",
						"&::-webkit-details-marker": { display: "none" },
						"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
						"&:focus > [data-pointer]": { visibility: "visible" },
						"[open] > &": { color: INK.gold },
					})}
				>
					<Pointer />
					<span mix={css({ flex: "1", paddingInlineEnd: px(8) })}>{from}</span>
					<span mix={css({ whiteSpace: "nowrap" })}>{place}</span>
				</summary>
				<div
					mix={css({
						display: "flex",
						gap: px(6),
						padding: `${px(2)} ${px(4)} ${px(foe === undefined ? 6 : 2)} ${px(POINTER_WIDTH + 4)}`,
					})}
				>
					{foe === undefined ? null : <FoeImage species={foe.species} width={28} height={28} />}
					<p mix={css({ flex: "1", minInlineSize: "0", margin: "0" })}>{children}</p>
				</div>
				{foe === undefined ? null : (
					<div mix={css({ paddingBlockEnd: px(6) })}>
						<Choice intent="bestiary-kind" species={foe.species}>
							{foe.open}
						</Choice>
					</div>
				)}
			</details>
		);
	};
}

namespace Chapter {
	export interface Props {
		title: string;
		/** How much of it is known, for a part that has an end. */
		count?: string;
		children: RemixNode;
	}
}

/** One of the parts, with how much of it is known. */
function Chapter(handle: Handle<Chapter.Props>) {
	return () => (
		<section mix={css({ marginBlockEnd: px(6) })}>
			<div
				mix={css({
					display: "flex",
					justifyContent: "space-between",
					padding: `${px(1)} ${px(4)}`,
					color: INK.quiet,
				})}
			>
				<h3 mix={css({ margin: "0", font: "inherit", color: INK.text })}>{handle.props.title}</h3>
				{handle.props.count}
			</div>
			{handle.props.children}
		</section>
	);
}

namespace JournalMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		journal: Journal;
		/** The strata to be ready for, from the nearest one. */
		ahead: ReadonlyArray<Stratum>;
		/** The styles to be ready for inside them. */
		styles?: ReadonlyArray<StyleAhead>;
		/** The foes that beat the character and still wait, from the oldest. */
		rivals?: ReadonlyArray<Rival>;
		/** The number of the dungeon, to tell a friend or to come back to it. */
		seed: number;
		/** The playthrough, whose requests under way are told. */
		progress?: Progress;
		isHardcore: boolean;
		/** Whether a cheat was ever used in the playthrough. */
		hasCheated?: boolean;
		/** What a new character has to do next. */
		errand?: Goal | null;
	}
}

/** Shows the journal, with its pages in a list that scrolls when there are many. */
export function JournalMenu(handle: Handle<JournalMenu.Props>) {
	return () => {
		let {
			ahead,
			errand = null,
			hasCheated = false,
			id,
			isHardcore,
			journal,
			progress,
			rivals = [],
			seed,
			t,
			styles = [],
		} = handle.props;
		let { all, found, told } = journal;
		let about = (species: FoeSpecies) => ({ foe: { species, open: t("bestiary.open") } });
		let job = progress?.jobs.taken ?? null;
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(270) })}>
						<Heading id={`${id}-title`}>{t("world.journal.title")}</Heading>
						<p
							mix={css({
								display: "flex",
								flexWrap: "wrap",
								gap: `0 ${px(12)}`,
								margin: `${px(1)} 0 ${px(5)}`,
								color: INK.quiet,
							})}
						>
							<span>{t("world.journal.dungeon", { number: `${seed}` })}</span>
							{isHardcore ? (
								<span mix={css({ color: "#ffa878" })}>{t("world.journal.oneLife")}</span>
							) : null}
							{hasCheated ? <span mix={css({ color: "#ffa878" })}>{t("cheats.mark")}</span> : null}
						</p>
						{errand === null ? null : (
							<p mix={css({ margin: `0 0 ${px(5)}`, color: INK.gold })}>
								{t("beginning.next", { errand: t(`beginning.errands.${errand}`) })}
							</p>
						)}
						<div
							mix={css({
								maxBlockSize: `min(${px(170)}, calc(100dvh - ${SAFE.top} - ${SAFE.bottom} - ${px(AROUND)} - var(--finger, 0px)))`,
								marginInline: px(-4),
								overflowY: "auto",
								overscrollBehavior: "contain",
								touchAction: "pan-y",
							})}
						>
							{progress === undefined || job === null ? null : (
								<Chapter title={t("menu.job")}>
									<Page
										from={jobName(t, job.goal)}
										place={jobProgress(t, job)}
										{...(job.goal.kind === "hunt" ? about(job.goal.species) : {})}
									>
										{jobText(t, seed, progress, job)}
									</Page>
								</Chapter>
							)}
							{progress === undefined || !progress.registered ? null : (
								<Chapter
									title={t("requests.journal.title")}
									count={t("world.journal.count", {
										count: progress.requests.taken.length,
										all: REQUESTS.most,
									})}
								>
									{progress.requests.taken.length === 0 ? (
										<p mix={css({ margin: `0 ${px(4)}` })}>{t("requests.journal.none")}</p>
									) : null}
									{progress.requests.taken.map((request) => (
										<Page
											key={request.id}
											from={t("requests.journal.from", {
												from: t(`people.${request.from}.name`),
											})}
											place={t("world.journal.floor", { floor: request.floor })}
											{...(request.goal.kind === "foe" ? about(request.goal.species) : {})}
										>
											{[
												goalText(t, request),
												headwayText(t, progress, request),
												t("requests.pay", { pay: request.pay }),
											]
												.flatMap((text) => (text === null ? [] : `${text}.`))
												.join(" ")}
										</Page>
									))}
								</Chapter>
							)}
							{rivals.length === 0 ? null : (
								<Chapter
									title={t("rivals.journal.title")}
									count={t("world.journal.count", { count: rivals.length, all: RIVALS.most })}
								>
									{rivals.map((rival) => (
										<Page
											key={rival.id}
											from={calledText(t, rival)}
											place={t("world.journal.floor", { floor: rival.floor })}
											{...about(rival.species)}
										>
											{rivalPage(t, rival)}
										</Page>
									))}
								</Chapter>
							)}
							{ahead.length === 0 ? null : (
								<Chapter title={t("world.journal.ahead")}>
									{ahead.flatMap(({ from, id: stratum, rules, to }) => [
										<Page
											key={from}
											from={t(`story.strata.${stratum}.name`)}
											place={t("world.journal.floors", { from, to })}
										>
											{t(`story.strata.${stratum}.rule`)}
											{stratum === "abyss"
												? rules.map((rule) => ` ${t(`story.strata.${rule}.rule`)}`)
												: null}
										</Page>,
										...styles
											.filter((one) => one.from >= from && one.to <= to)
											.map((one) => (
												<Page
													key={one.style}
													from={t(`styles.${one.style}.name`)}
													place={t("world.journal.floors", { from: one.from, to: one.to })}
												>
													{t(`styles.${one.style}.note`)}
												</Page>
											)),
									])}
								</Chapter>
							)}
							<Chapter
								title={t("world.journal.found")}
								count={t("world.journal.count", { count: found.length, all: all.found })}
							>
								{found.length === 0 ? (
									<p mix={css({ margin: `0 ${px(4)}` })}>{t("world.journal.empty")}</p>
								) : null}
								{found.map(({ floor, id: page }) => (
									<Page
										key={page}
										from={t(`story.fragments.${page}.from`)}
										place={
											floor === null ? t("world.journal.town") : t("world.journal.floor", { floor })
										}
									>
										{t(`story.fragments.${page}.text`)}
									</Page>
								))}
							</Chapter>
							{told.length === 0 ? null : (
								<Chapter
									title={t("world.journal.told")}
									count={t("world.journal.count", { count: told.length, all: all.told })}
								>
									{told.map((page, index) => (
										<Page
											key={page}
											from={t("world.reading.guild")}
											place={t("world.journal.truth", { number: index + 1 })}
										>
											{t(`story.truths.${page}`)}
										</Page>
									))}
								</Chapter>
							)}
						</div>
						<div mix={css({ marginInline: px(-4) })}>
							<Menu>
								<Choice intent="back" autofocus>
									{t("world.journal.back")}
								</Choice>
							</Menu>
						</div>
					</div>
				</Panel>
			</GameDialog>
		);
	};
}
