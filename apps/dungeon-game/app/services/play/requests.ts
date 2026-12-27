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

import { isDue, partsOf } from "~/app/services/game/requests/talking";

import { wordsOf } from "./economy/news";

/** The name each request of a person has in the texts, in the order of the rules. */
export const TALE_KEYS = ["first", "second", "third"] as const;

/** One of the texts of a request, with the name of its foe when it has one. */
function taleText(
	t: I18n["t"],
	{ from, goal, tale }: Request,
	part: "ask" | "met" | "thanks",
): string {
	let name = goal.kind === "foe" ? goal.name : "";
	let key = `requests.people.${from}.${TALE_KEYS[tale - 1]!}.${part}`;
	return t(key as "requests.people.neighbor-1.first.ask", { name });
}

/** What somebody says to ask for something. */
export function askText(t: I18n["t"], request: Request): string {
	return taleText(t, request, "ask");
}

/** What is said by whoever was met below because of a request. */
export function metText(t: I18n["t"], request: Request): string {
	return taleText(t, request, "met");
}

/** What somebody says about their request in place of their own line, or null when it is not about one. */
export function requestText(t: I18n["t"], { request }: Speech): string | null {
	if (request === undefined) return null;
	let { from, says } = request;
	return says === "thanks" ? taleText(t, request, "thanks") : t(`requests.people.${from}.${says}`);
}

/** What there is to do for a request, in one line. */
export function goalText(t: I18n["t"], { floor, goal }: Pick<Request, "floor" | "goal">): string {
	switch (goal.kind) {
		case "foe": {
			let { one: species } = wordsOf(t, goal.species);
			return t("requests.goals.foe", { floor, name: goal.name, species });
		}
		case "bring":
			return t("requests.goals.bring", {
				floor,
				count: goal.count,
				part: t(`items.parts.${goal.part}`).toLocaleLowerCase(),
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
	}
}

/** How a request under way is going: what is left to tell, or the parts there already are; null before that. */
export function headwayText(
	t: I18n["t"],
	progress: Progress,
	request: TakenRequest,
): string | null {
	let { from, goal } = request;
	if (isDue(progress, request)) return t("requests.due", { from: t(`people.${from}.name`) });
	if (goal.kind !== "bring") return null;
	return t("requests.parts", { have: partsOf(progress, goal), count: goal.count });
}

/** What a notice says of a request that was just done. */
function doneText(t: I18n["t"], goal: RequestGoal, from: string): string {
	switch (goal.kind) {
		case "foe":
			return t("requests.notices.beaten", { from, name: goal.name });
		case "bring":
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

/** The words for an event about a request, or null for any other and for an answer, which is heard. */
export function requestNotice({
	kind,
	request,
}: Pick<GameEvent, "kind" | "request">): ((t: I18n["t"]) => string) | null {
	if (request === undefined || (kind !== "request-paid" && kind !== "request-done")) return null;
	let { from, goal, pay } = request;
	return (t) => {
		let name = t(`people.${from}.name`);
		if (kind === "request-done") return doneText(t, goal, name);
		return t("requests.notices.paid", { from: name, pay });
	};
}
