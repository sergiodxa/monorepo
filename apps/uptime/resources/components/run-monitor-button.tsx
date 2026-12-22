/**
 * Client island: a real `<form>` posting to the "run monitor" action works with no
 * JS; once hydrated, `on("submit")` intercepts it to `fetch()` the same action
 * instead, showing a spinner via `Button`'s `isPending` while it's in flight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { intl } from "@sdxc/i18n/ui";
import { PlayIcon } from "@sdxc/icons";
import { iife } from "@sdxc/iife";
import { m } from "@sdxc/u/size";
import { Button } from "@sdxc/ui";
import { pageToaster, Toast } from "@sdxc/ui/app";
import { clientEntry, on } from "remix/component";
import * as s from "remix/data-schema";

import { RunStatusSchema, waitForCheck } from "./wait-for-check";

/**
 * Every named `Frame` on the monitor detail page whose content a completed check can
 * change. Listed here rather than derived, because the button sits in the page header,
 * outside all of them, and `handle.frames.get()` is a lookup by name.
 */
const MONITOR_FRAMES = [
	"monitor-card-usage",
	"monitor-card-slowest-result",
	"monitor-card-p99-response-time",
	"monitor-card-uptime",
	"monitor-card-uptime-history",
];

/** The action's JSON answer: whether a check was enqueued, plus the state to compare against. */
const PlayResponseSchema = s.object({
	queued: s.boolean(),
	status: RunStatusSchema,
	checkedAt: s.nullable(s.number()),
});

/** Props must be a `type` (not `interface`) to satisfy `SerializableProps`. */
type RunMonitorButtonProps = {
	action: string;
	monitorId: string;
	/** Absolute path of the run-status route for this monitor, polled after a run starts. */
	statusUrl: string;
	/** The monitor's name, interpolated into the toast copy. */
	name: string;
};

/**
 * The toast a status change deserves, or `undefined` when the check left the
 * monitor where it was — only a change is worth announcing.
 */
export function transitionToast(
	t: Translate,
	name: string,
	previous: string | null,
	current: "up" | "down" | "degraded" | null,
): Toast.Message | undefined {
	if (current === null || current === previous) return undefined;

	let color = iife((): Toast.Color => {
		if (current === "up") return "success";
		if (current === "degraded") return "warning";
		return "danger";
	});
	return {
		title: t(`page.monitor.run.toast.${current}`, { name }),
		description: t("page.monitor.run.toast.changed"),
		color: color,
	};
}

/**
 * Posts {@link RunMonitorButtonProps.action} with the monitor's id, spinning
 * the icon until the request settles, then reloads the affected frames before
 * toasting so the toast lands over numbers that already reflect the result.
 */
export const RunMonitorButton = clientEntry(
	import.meta.url,
	function RunMonitorButton(handle: Handle<RunMonitorButtonProps>) {
		let pending = false;

		return () => {
			let t = intl(handle).t;

			return (
				<form
					method="post"
					action={handle.props.action}
					mix={[
						m(0),
						on("submit", async (event) => {
							event.preventDefault();
							let body = new FormData(event.currentTarget);
							/**
							 * The island's own signal, not the render-scoped one: `handle.update()`
							 * below aborts the latter, and this flow outlives several updates.
							 */
							let signal = handle.signal;

							pending = true;
							void handle.update();

							try {
								let response = await fetch(handle.props.action, {
									method: "POST",
									credentials: "same-origin",
									headers: { accept: "application/json" },
									body,
									signal,
								});
								if (!response.ok) return;

								let run = s.parse(PlayResponseSchema, await response.json());

								if (!run.queued) {
									pageToaster().add({
										title: t("page.monitor.run.toast.notQueued.title"),
										description: t("page.monitor.run.toast.notQueued.description"),
										color: "danger",
									});
									return;
								}

								let status = await waitForCheck(handle.props.statusUrl, run.checkedAt, signal);
								if (status === undefined) return;

								/** Only frames the page actually rendered have anything to reload, so a missing lookup is filtered out. */
								let frames = MONITOR_FRAMES.map((name) => handle.frames.get(name)).filter(
									(frame) => frame !== undefined,
								);
								await Promise.all(frames.map((frame) => frame.reload()));

								let toast = transitionToast(t, handle.props.name, run.status, status);
								if (toast) pageToaster().add(toast);
							} catch {
								/** A failed run already shows in the page, so this stays silent rather than risking a wrong toast. */
							} finally {
								pending = false;
								void handle.update();
							}
						}),
					]}
				>
					<input type="hidden" name="monitor_id" value={handle.props.monitorId} />
					<Button type="submit" color="neutral" isPending={pending} disabled={pending}>
						<PlayIcon size={16} strokeWidth={1.5} />
						{t("page.monitor.header.action.play")}
					</Button>
				</form>
			);
		};
	},
);

export default RunMonitorButton;
