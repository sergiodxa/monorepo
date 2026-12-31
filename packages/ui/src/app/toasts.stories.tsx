/**
 * The page's stack of toasts, raised by the buttons an app would raise them from: outcomes, five at
 * once, Undo after a delete, a save it follows, and one the server left for the next page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { listStyle } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { m, maxIs, p } from "@sdxc/u/size";

import { Button } from "../components/button.js";

import { pageToaster, TOAST_UNDO_DURATION } from "./toast.js";
import { Toasts } from "./toasts.js";

/** What the region and its close buttons announce. */
const LABELS = { region: "Notifications", dismiss: "Dismiss" };

/** The monitors the stories act on. */
const MONITORS = ["Checkout API", "Search", "Webhooks", "Status page", "Billing"];

/** Raises a success and a failure with its recovery step. */
export const RaiseOutcomes = clientEntry(import.meta.url, function RaiseOutcomes(_handle: Handle) {
	return () => (
		<>
			<div mix={hstack({ gap: 2, align: "center" })}>
				<Button
					mix={on("click", () => {
						pageToaster().add({ color: "success", title: "Status page published" });
					})}
				>
					Publish
				</Button>
				<Button
					color="danger"
					variant="outline"
					mix={on("click", () => {
						pageToaster().add({
							color: "danger",
							title: "Couldn't upload checks.yml",
							description: "Unknown key “retires”. Fix it and try again.",
						});
					})}
				>
					Upload a bad file
				</Button>
			</div>
			<Toasts labels={LABELS} />
		</>
	);
});

/** Raises five toasts at once, so the stack has something to fold. */
export const RaiseFive = clientEntry(import.meta.url, function RaiseFive(_handle: Handle) {
	return () => (
		<>
			<Button
				mix={on("click", () => {
					for (let name of MONITORS) {
						pageToaster().add({ title: `${name} paused` }, { duration: 8000 });
					}
				})}
			>
				Pause five monitors
			</Button>
			<Toasts labels={LABELS} max={3} />
		</>
	);
});

/** A list whose Delete buttons act at once and offer Undo. */
export const DeleteWithUndo = clientEntry(import.meta.url, function DeleteWithUndo(handle: Handle) {
	let monitors = MONITORS.slice(0, 3);

	/** Deletes `name` now and offers to put it back where it was. */
	function remove(name: string) {
		let index = monitors.indexOf(name);
		monitors = monitors.filter((monitor) => monitor !== name);
		void handle.update();

		pageToaster().add(
			{
				title: "Monitor deleted",
				description: name,
				action: {
					label: "Undo",
					onAction() {
						monitors.splice(index, 0, name);
						void handle.update();
					},
				},
			},
			{ duration: TOAST_UNDO_DURATION },
		);
	}

	return () => (
		<>
			<ul mix={[vstack({ gap: 2, align: "stretch" }), m(0), p(0), listStyle(), maxIs("20rem")]}>
				{monitors.map((name) => (
					<li key={name} mix={hstack({ gap: 3, align: "center", justify: "between" })}>
						{name}
						<Button
							size="sm"
							variant="outline"
							color="danger"
							mix={on("click", () => remove(name))}
						>
							Delete
						</Button>
					</li>
				))}
			</ul>
			<Toasts labels={LABELS} />
		</>
	);
});

/** Settles after a second and a half, the way a slow save would. */
function saveMonitor(fail: boolean): Promise<void> {
	return new Promise((resolve, reject) => {
		setTimeout(() => (fail ? reject(new Error("timeout")) : resolve()), 1500);
	});
}

/** Two saves, each followed by one toast from start to end. */
export const FollowASave = clientEntry(import.meta.url, function FollowASave(_handle: Handle) {
	/** Starts a save and lets one toast follow it. */
	function save(fail: boolean) {
		pageToaster().promise(saveMonitor(fail), {
			loading: { title: "Saving monitor", loading: true },
			success: { title: "Monitor saved", color: "success" },
			error: { title: "Couldn't save monitor. Try again.", color: "danger" },
		});
	}

	return () => (
		<>
			<div mix={hstack({ gap: 2, align: "center" })}>
				<Button mix={on("click", () => save(false))}>Save</Button>
				<Button variant="outline" mix={on("click", () => save(true))}>
					Save, then fail
				</Button>
			</div>
			<Toasts labels={LABELS} />
		</>
	);
});

export default {
	raiseOne: () => <RaiseOutcomes />,
	stack: () => <RaiseFive />,
	undo: () => <DeleteWithUndo />,
	followASave: () => <FollowASave />,
	fromTheServer: () => (
		<Toasts
			labels={LABELS}
			initial={[
				{
					id: "monitor-deleted",
					color: "success",
					title: "Monitor deleted",
					description: "Checkout API",
					duration: null,
					action: {
						label: "Undo",
						form: { action: "/monitors/restore", fields: { monitor: "checkout-api" } },
					},
				},
			]}
		/>
	),
} satisfies Stories;
