/**
 * Client island: the status beside a monitor's title. On the visit right after a team created
 * its first monitor it waits for that monitor's first check, brings the page up to date with
 * the result, and throws confetti out of the status when the check found the site up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { confetti } from "@sdxc/confetti";
import { intl } from "@sdxc/i18n/ui";
import { StatusDot } from "@sdxc/ui";
import { whileLive } from "@sdxc/ui/mixins";
import { clientEntry, ref } from "remix/component";

import { waitForCheck } from "./wait-for-check";

/** The dot drawn for each state; a monitor paused or never checked is neutral. */
const STATUS_COLOR = {
	up: "success",
	degraded: "warning",
	down: "danger",
	unknown: "neutral",
	disabled: "neutral",
} as const;

/** The app's success greens, 300 to 600, written out because a canvas reads no custom property. */
const CONFETTI_COLORS = [
	"oklch(0.83 0.14 142)",
	"oklch(0.73 0.18 142)",
	"oklch(0.62 0.19 142)",
	"oklch(0.52 0.173 142)",
];

/** Props must be a `type` (not `interface`) to satisfy `SerializableProps`. */
type MonitorStatusProps = {
	/** The last check's outcome, `unknown` before the first one, or `disabled`. */
	status: keyof typeof STATUS_COLOR;
	/** Absolute path of this monitor's run-status route, which also tells one monitor from another. */
	statusUrl: string;
	/** Whether this visit celebrates the monitor's first check once it comes back up. */
	celebrate: boolean;
};

/**
 * Draws the status, following one monitor at a time: the page updates in place when the visitor
 * moves to another monitor or reloads, so what a visit celebrates is settled when it starts.
 */
export const MonitorStatus = clientEntry(
	import.meta.url,
	function MonitorStatus(handle: Handle<MonitorStatusProps>) {
		let visit: MonitorStatusProps | undefined;
		let landed: "up" | "down" | "degraded" | undefined;
		let indicator: Element | undefined;

		/**
		 * Reloads the whole page in place, so its cards and last-check rows agree with the status.
		 * The address is passed because a page reached by a form's redirect may still reload the form.
		 *
		 * @returns Whether the visitor is still on the page, which a failed reload leaves as it was.
		 */
		async function refreshPage(): Promise<boolean> {
			try {
				let reload = await handle.frames.top.reload({ src: location.href });
				if (reload.aborted) return false;
				landed = undefined;
			} catch {
				/** The status already shows the result, so the rest of the page waits for the next load. */
			}
			return true;
		}

		/**
		 * Waits out the first check of the monitor a visit opened. The visitor arrives from a form
		 * they had scrolled down, which the shell keeps, so the status comes into view first.
		 */
		let follow = whileLive(handle, async (current: MonitorStatusProps, signal: AbortSignal) => {
			if (!current.celebrate) return;
			indicator?.scrollIntoView({ block: "center" });
			let status = current.status;

			if (status === "unknown") {
				let result = await waitForCheck(current.statusUrl, null, signal);
				if (!result || signal.aborted) return;
				status = landed = result;
				await handle.update();
				if (!(await refreshPage()) || signal.aborted) return;
			}

			if (status === "up" && indicator) {
				void confetti({ from: indicator, colors: CONFETTI_COLORS });
			}
		});

		return () => {
			let t = intl(handle).t;
			if (visit?.statusUrl !== handle.props.statusUrl) {
				visit = { ...handle.props };
				landed = undefined;
			}
			follow(visit);
			let status = landed ?? handle.props.status;

			return (
				<StatusDot
					color={STATUS_COLOR[status]}
					mix={[
						ref((node) => {
							indicator = node;
						}),
					]}
				>
					{status === "disabled"
						? t("page.httpMonitors.table.disabled")
						: t(`page.httpMonitors.table.status.${status}`)}
				</StatusDot>
			);
		};
	},
);

export default MonitorStatus;
