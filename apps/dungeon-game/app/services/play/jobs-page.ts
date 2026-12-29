/**
 * The job of the Guild in words, for whoever looks at it away from the counter: why it was asked for,
 * where to go, and how long is left to hand it in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { JobLog, Progress } from "~/app/services/game/types";

import { outbreakOfJob } from "~/app/services/game/economy/outbreaks";
import { isDone } from "~/app/services/game/jobs";

import { jobText } from "./trade-offers";

/** What there is to know of a job, a sentence for each line. One already done only says where it is paid. */
export function jobLines(
	t: I18n["t"],
	seed: number,
	progress: Progress,
	taken: NonNullable<JobLog["taken"]>,
): string[] {
	let outbreak = outbreakOfJob(progress.economy, taken);
	let left = taken.due - progress.day;
	return [
		outbreak === null
			? []
			: t(`jobs.page.${outbreak.kind === "king" ? "king" : "outbreak"}`, { floor: outbreak.floor }),
		taken.goal.kind === "depth" && taken.done > 0 && !isDone(taken)
			? t("jobs.floor", { floor: taken.done })
			: [],
		jobText(t, seed, progress, taken),
		left > 0 ? t("jobs.page.left", { count: left }) : [],
		isDone(taken) ? t("jobs.page.handIn") : [],
	].flat();
}
