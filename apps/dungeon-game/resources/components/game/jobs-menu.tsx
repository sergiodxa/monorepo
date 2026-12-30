/**
 * What the character has agreed to do: the Guild's job, with how far it is, until when and what it pays,
 * and then every favor somebody of the town is waiting for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { FoeSpecies, Progress } from "~/app/services/game/types";
import type { Item } from "~/resources/art/icons";

import { goalCount, isDone } from "~/app/services/game/jobs";
import { KEEPSAKES } from "~/app/services/game/neighborhood/balance";
import { keepsakePay } from "~/app/services/game/neighborhood/keepsakes";
import { REQUESTS } from "~/app/services/game/requests/balance";
import { jobLines } from "~/app/services/play/jobs-page";
import { collectorName, huntText } from "~/app/services/play/neighborhood";
import { atMost, SAFE } from "~/app/services/play/page";
import { goalText, headwayText } from "~/app/services/play/requests";
import { JOB_ICONS, jobName, jobProgress } from "~/app/services/play/trade-offers";
import { TOKENS } from "~/resources/art/icons";

import { FoeImage } from "./foe-image";
import { GameDialog } from "./game-dialog";
import { ItemIcon } from "./item-icon";
import { Choice, Menu } from "./menu";
import { Heading, INK, Panel } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** What the window takes besides its list: the frame, the title and the way out. */
const AROUND = 66;

/** The width of the drawing of what is asked for. */
const PICTURE = 40;

namespace Part {
	export interface Props {
		title: string;
		/** How many of the most there can be. */
		count?: string;
		children: RemixNode;
	}
}

/** The job, or the favors, under their name. */
function Part(handle: Handle<Part.Props>) {
	return () => (
		<section mix={css({ marginBlockEnd: px(6) })}>
			<div mix={css({ display: "flex", justifyContent: "space-between", paddingInline: px(4) })}>
				<h3 mix={css({ margin: "0", font: "inherit", color: INK.quiet })}>{handle.props.title}</h3>
				<span mix={css({ color: INK.quiet })}>{handle.props.count}</span>
			</div>
			{handle.props.children}
		</section>
	);
}

namespace Deal {
	export interface Props {
		/** What is asked for, as a drawing; nothing for what has none. */
		picture: { foe: FoeSpecies } | { icon: Item | "stairs" } | null;
		title: string;
		/** What there is to know of it, a paragraph for each. */
		lines: ReadonlyArray<string>;
		/** What it pays, in words. */
		pay: string;
		/** What the button to the page of its foe says. */
		open: string;
		children?: RemixNode;
	}
}

/** One thing agreed to, with the way to the page of the foe it is about. */
function Deal(handle: Handle<Deal.Props>) {
	return () => {
		let { children, lines, open, pay, picture, title } = handle.props;
		return (
			<>
				<div mix={css({ display: "flex", gap: px(7), padding: `${px(3)} ${px(4)} ${px(2)}` })}>
					{picture === null ? null : (
						<span
							mix={css({
								display: "grid",
								flex: "none",
								alignSelf: "start",
								placeItems: "center",
								inlineSize: px(PICTURE + 4),
								blockSize: px(PICTURE + 4),
								background: INK.well,
								outline: `${px(1)} solid ${INK.seam}`,
							})}
						>
							{"foe" in picture ? (
								<FoeImage species={picture.foe} width={PICTURE} height={PICTURE} />
							) : (
								<ItemIcon item={picture.icon} />
							)}
						</span>
					)}
					<div mix={css({ flex: "1", minInlineSize: "0" })}>
						<h4 mix={css({ margin: "0", font: "inherit", color: "#ffffff" })}>{title}</h4>
						{children}
						{lines.map((line) => (
							<p key={line} mix={css({ margin: "0" })}>
								{line}
							</p>
						))}
						<p mix={css({ display: "flex", gap: px(4), margin: `${px(2)} 0 0`, color: INK.gold })}>
							<span mix={css({ flex: "none", paddingBlockStart: px(2) })}>
								<PixelIcon grid={TOKENS.coin.grid} palette={TOKENS.coin.palette} />
							</span>
							{pay}
						</p>
					</div>
				</div>
				{picture !== null && "foe" in picture ? (
					<Choice intent="bestiary-kind" species={picture.foe}>
						{open}
					</Choice>
				) : null}
			</>
		);
	};
}

namespace Headway {
	export interface Props {
		/** From 0 to 1. */
		share: number;
		text: string;
	}
}

/** How much of the job is done, as a bar and in numbers. */
function Headway(handle: Handle<Headway.Props>) {
	return () => {
		let { share, text } = handle.props;
		return (
			<div mix={css({ display: "flex", alignItems: "center", gap: px(6), color: INK.gold })}>
				<span
					aria-hidden="true"
					mix={css({
						flex: "1",
						blockSize: px(5),
						background: INK.well,
						outline: `${px(1)} solid ${INK.seam}`,
					})}
				>
					<span
						style={{ inlineSize: `${Math.round(share * 100)}%` }}
						mix={css({ display: "block", blockSize: "100%", background: INK.gold })}
					/>
				</span>
				{text}
			</div>
		);
	};
}

namespace JobsMenu {
	export interface Props {
		id: string;
		t: I18n["t"];
		seed: number;
		progress: Progress;
	}
}

/** Shows the job and the favors in a list that scrolls when it is long. Only looking changes nothing. */
export function JobsMenu(handle: Handle<JobsMenu.Props>) {
	return () => {
		let { id, progress, seed, t } = handle.props;
		let job = progress.jobs.taken;
		let { taken: requests } = progress.requests;
		let { hunt } = progress.neighborhood;
		let payOf = (pay: number) => t("requests.pay", { pay });
		let open = t("bestiary.open");
		return (
			<GameDialog id={id} labelledby={`${id}-title`}>
				<Panel>
					<div mix={css({ inlineSize: atMost(250) })}>
						<Heading id={`${id}-title`}>{t("jobs.page.title")}</Heading>
						<div
							mix={css({
								maxBlockSize: `min(${px(190)}, calc(100dvh - ${SAFE.top} - ${SAFE.bottom} - ${px(AROUND)} - var(--finger, 0px)))`,
								marginBlockStart: px(5),
								marginInline: px(-4),
								overflowY: "auto",
								overscrollBehavior: "contain",
								touchAction: "pan-y",
							})}
						>
							<Part title={t("jobs.page.guild")}>
								{job === null ? (
									<p mix={css({ margin: `0 ${px(4)}` })}>
										{t(`jobs.page.${progress.registered ? "none" : "stranger"}`)}
									</p>
								) : (
									<Deal
										picture={
											job.goal.kind === "hunt"
												? { foe: job.goal.species }
												: { icon: JOB_ICONS[job.goal.kind] }
										}
										title={jobName(t, job.goal)}
										lines={jobLines(t, seed, progress, job)}
										pay={payOf(job.pay)}
										open={open}
									>
										<Headway
											share={isDone(job) ? 1 : job.done / goalCount(job.goal)}
											text={jobProgress(t, job)}
										/>
									</Deal>
								)}
							</Part>
							{progress.registered ? (
								<Part
									title={t("requests.journal.title")}
									count={t("world.journal.count", { count: requests.length, all: REQUESTS.most })}
								>
									{hunt === null ? null : (
										<Deal
											picture={null}
											title={t("neighborhood.keepsakes.journal", {
												from: collectorName(t, hunt.set),
											})}
											lines={[
												`${huntText(t, hunt)}.`,
												t("requests.parts", { have: hunt.found, count: KEEPSAKES.count }),
											]}
											pay={payOf(keepsakePay(progress))}
											open={open}
										/>
									)}
									{requests.length === 0 && hunt === null ? (
										<p mix={css({ margin: `0 ${px(4)}` })}>{t("requests.journal.none")}</p>
									) : null}
									{requests.map((request) => {
										let headway = headwayText(t, progress, request);
										let { goal } = request;
										return (
											<Deal
												key={request.id}
												picture={
													goal.kind === "foe" || goal.kind === "bring"
														? { foe: goal.species }
														: null
												}
												title={t("requests.journal.from", {
													from: t(`people.${request.from}.name`),
												})}
												lines={[goalText(t, request), headway].flatMap((line) =>
													line === null ? [] : `${line}.`.replace(/\.\.$/, "."),
												)}
												pay={payOf(request.pay)}
												open={open}
											/>
										);
									})}
								</Part>
							) : null}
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
