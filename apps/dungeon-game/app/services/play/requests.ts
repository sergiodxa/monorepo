/**
 * The requests of the town in words: what is asked and answered, what there is to do, how far it is, and
 * what a notice says once it is done and paid.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Request, RequestGoal, TakenRequest } from "~/app/services/game/requests/state";
import type { GameEvent, Progress, Speech } from "~/app/services/game/types";

import { wordsOf } from "./economy/news";
import { titleText } from "./rivals";

/** The name each request of a person has in the texts, in the order of the rules. */
export const TALE_KEYS = ["first", "second", "third"] as const;

/** One of the texts of a request, with the name of its foe when it has one. */
function taleText(
	t: I18n["t"],
	{ floor, from, goal, tale }: Request,
	part: "ask" | "met" | "thanks",
): string {
	if (goal.kind === "escort") {
		if (part === "ask") return t(`requests.escorts.${goal.who}.ask`, { floor });
		return t(`requests.escorts.${goal.who}.arrived`);
	}
	let name = goal.kind === "foe" ? goal.name : "";
	let key = `requests.people.${from}.${TALE_KEYS[tale - 1]!}.${part}`;
	return t(key as "requests.people.neighbor-1.first.ask", { name });
}

/** What somebody says to ask for something. */
export function askText(t: I18n["t"], request: Request): string {
	return taleText(t, request, "ask");
}

/** What is said by whoever was met below because of a request, or was taken there. */
export function metText(t: I18n["t"], request: Request): string {
	return taleText(t, request, "met");
}

/** What somebody answers to a yes, a no or a question about how it goes. */
export function answerText(
	t: I18n["t"],
	{ from, goal }: Request,
	says: "accepted" | "declined" | "waiting",
): string {
	if (goal.kind === "escort" && says !== "declined") {
		return t(`requests.escorts.${goal.who}.${says}`);
	}
	return t(`requests.people.${from}.${says}`);
}

/** What somebody says about their request in place of their own line, or null when it is not about one. */
export function requestText(t: I18n["t"], { request }: Speech): string | null {
	if (request === undefined) return null;
	let { says } = request;
	return says === "thanks" ? taleText(t, request, "thanks") : answerText(t, request, says);
}

/** What there is to do for a request, in one line. */
export function goalText(t: I18n["t"], { floor, goal }: Pick<Request, "floor" | "goal">): string {
	switch (goal.kind) {
		case "foe": {
			let { one: species } = wordsOf(t, goal.species);
			let title = titleText(t, { ...goal, floor });
			let name = title === null ? goal.name : t("rivals.titled", { name: goal.name, title });
			return t("requests.goals.foe", { floor, name, species });
		}
		case "bring":
			return t("requests.goals.bring", {
				floor,
				count: goal.count,
				part: t(`requests.gathers.${goal.part}`).toLocaleLowerCase(),
				species: wordsOf(t, goal.species).many,
			});
		case "find":
			return t("requests.goals.find", { floor, thing: t(`requests.things.${goal.thing}`) });
		case "meet":
			return t("requests.goals.meet", { floor, who: t(`requests.strangers.${goal.who}`) });
		case "deliver":
			return t("requests.goals.deliver", {
				floor,
				thing: t(`requests.things.${goal.thing}`),
				who: t(`requests.strangers.${goal.who}`),
			});
		case "escort":
			return t("requests.goals.escort", { floor, who: t(`people.${goal.who}.name`) });
	}
}

/** How a request under way is going: what is left to tell, or how much was gathered; null before that. */
export function headwayText(
	t: I18n["t"],
	progress: Progress,
	request: TakenRequest,
): string | null {
	let { from, goal } = request;
	if (request.isDone) return t("requests.due", { from: t(`people.${from}.name`) });
	if (goal.kind === "escort") {
		return t(request.isBelow === true ? "requests.escort.below" : "requests.escort.waiting");
	}
	if (progress.company.hired.some(({ guestOf }) => guestOf === request.id)) {
		return t("requests.escort.below");
	}
	if (goal.kind !== "bring") return null;
	return t("requests.parts", { have: request.have ?? 0, count: goal.count });
}

/** What a notice says of a request that was just done. */
function doneText(t: I18n["t"], goal: Exclude<RequestGoal, { kind: "foe" }>, from: string): string {
	switch (goal.kind) {
		case "bring":
		case "escort":
			return t("requests.due", { from });
		case "find":
			return t("requests.notices.found", { from, thing: t(`requests.things.${goal.thing}`) });
		case "meet":
			return t("requests.notices.met", { from, who: t(`requests.strangers.${goal.who}`) });
		case "deliver":
			return t("requests.notices.delivered", {
				from,
				thing: t(`requests.things.${goal.thing}`),
				who: t(`requests.strangers.${goal.who}`),
			});
	}
}

/** The words for an event about a request, or null for any other, for an answer, which is heard, and for a foe that fell, which has a message of its own. */
export function requestNotice({
	count = 0,
	end = "returned",
	kind,
	request,
}: Pick<GameEvent, "count" | "end" | "kind" | "request">): ((t: I18n["t"]) => string) | null {
	if (request === undefined) return null;
	if (kind === "request-failed") {
		let { floor, from } = request;
		return (t) => t(`requests.escort.${end}`, { floor, from: t(`people.${from}.name`) });
	}
	if (kind === "gathered" && request.goal.kind === "bring") {
		let { goal } = request;
		return (t) =>
			t("requests.notices.gathered", {
				part: t(`requests.gathers.${goal.part}`),
				have: count,
				count: goal.count,
			});
	}
	if (kind !== "request-paid" && kind !== "request-done") return null;
	let { from, goal, pay } = request;
	if (kind === "request-done" && goal.kind === "foe") return null;
	return (t) => {
		let name = t(`people.${from}.name`);
		if (kind === "request-done" && goal.kind !== "foe") return doneText(t, goal, name);
		return t("requests.notices.paid", { from: name, pay });
	};
}
