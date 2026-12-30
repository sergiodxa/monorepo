/**
 * The board in the street in words: the title and the text of each of its notices, which tell what happens
 * and where, and never offer anything.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Notice } from "~/app/services/game/notices";
import type { Request } from "~/app/services/game/requests/state";
import type { FoeSpecies, Progress } from "~/app/services/game/types";

import { outbreakOfJob } from "~/app/services/game/economy/outbreaks";

import { wordsOf } from "./economy/news";

/** What a notice says. */
export interface NoticeWords {
	title: string;
	text: string;
	/** The kind of foe it is about, or null for none. */
	foe: FoeSpecies | null;
}

/** What somebody wants, in a few words. */
function wishText(t: I18n["t"], { goal }: Request): string {
	switch (goal.kind) {
		case "foe":
			return t("board.request.foe", { name: goal.name, ...wordsOf(t, goal.species) });
		case "bring": {
			let part = t(`requests.gathers.${goal.part}`).toLocaleLowerCase();
			let { many } = wordsOf(t, goal.species);
			return t("board.request.bring", { count: goal.count, many, part });
		}
		case "find":
			return t("board.request.find", { thing: t(`requests.things.${goal.thing}`) });
		case "meet":
			return t("board.request.meet", { who: t(`requests.strangers.${goal.who}`) });
		case "deliver":
			return t("board.request.deliver", {
				thing: t(`requests.things.${goal.thing}`),
				who: t(`requests.strangers.${goal.who}`),
			});
		case "escort":
			return t("board.request.escort");
	}
}

/** The kind of foe a notice is about. */
function foeOf(notice: Notice): FoeSpecies | null {
	if (notice.kind === "feast") return null;
	if (notice.kind !== "request") return notice.stirring.species;
	let { goal } = notice.request;
	return goal.kind === "foe" || goal.kind === "bring" ? goal.species : null;
}

/** The words of a notice today. The Guild's pay for an outbreak or a king is told while its job can still be taken. */
export function noticeWords(
	t: I18n["t"],
	notice: Notice,
	{ day, economy, jobs }: Pick<Progress, "day" | "economy" | "jobs">,
): NoticeWords {
	let foe = foeOf(notice);
	if (notice.kind === "feast") {
		let when = notice.day <= day ? ("today" as const) : ("soon" as const);
		return {
			title: t("neighborhood.feast.board.title"),
			text: t(`neighborhood.feast.board.${when}`, { day: notice.day }),
			foe,
		};
	}
	if (notice.kind === "request") {
		let { isAtGuild, request } = notice;
		let wish = wishText(t, request);
		return {
			title: t("board.request.title", { from: t(`people.${request.from}.name`) }),
			text: isAtGuild ? `${wish} ${t("board.request.inside")}` : wish,
			foe,
		};
	}
	let { stirring } = notice;
	let words = wordsOf(t, stirring.species);
	if (stirring.kind === "wanderer") {
		let { since } = stirring;
		return {
			title: t(since <= day ? "board.wanderer.today" : "board.wanderer.tomorrow"),
			text: t("board.wanderer.text", { day: since, ...words }),
			foe,
		};
	}
	if (stirring.kind === "rare") {
		return { title: t("board.rare.title"), text: t("board.rare.text", words), foe };
	}
	let about = stirring.kind === "king" ? ("king" as const) : ("outbreak" as const);
	let isTaken = jobs.taken !== null && outbreakOfJob(economy, jobs.taken)?.id === stirring.id;
	let job = [
		...(isTaken ? [t(`board.${about}.taken`)] : []),
		...(stirring.isPosted ? [] : [t(`board.${about}.pays`)]),
	];
	return {
		title: t(`board.${about}.title`),
		text: [t(`board.${about}.text`, words), ...job].join(" "),
		foe,
	};
}
