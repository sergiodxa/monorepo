/**
 * One toast by itself: its tones, with an icon, a description or a spinner, and a failure whose
 * Retry and Dismiss close it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon } from "@sdxc/icons";
import { vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";

import { Button } from "../components/button.js";
import { Spinner } from "../components/spinner.js";
import { dismiss } from "../mixins/index.js";

import { Toast } from "./toast.js";

/** A toast that waits for one of its buttons, and a button to bring it back. */
export const FailedUpload = clientEntry(import.meta.url, function FailedUpload(handle: Handle) {
	let open = true;

	/** Shows the toast or takes it off the page, as the queue that raised it would. */
	function setOpen(next: boolean) {
		open = next;
		void handle.update();
	}

	return () =>
		open ? (
			<Toast
				id="toast-failed-upload"
				color="danger"
				live="assertive"
				mix={[maxIs("24rem"), dismiss({ duration: null }), on("ui:dismiss", () => setOpen(false))]}
			>
				<Toast.Content>
					<Toast.Title>Upload of checks.yml failed</Toast.Title>
				</Toast.Content>
				<Toast.Action mix={on("click", () => setOpen(false))}>Retry</Toast.Action>
				<Toast.Cancel commandfor="toast-failed-upload" command="--ui-dismiss">
					Dismiss
				</Toast.Cancel>
			</Toast>
		) : (
			<Button variant="outline" mix={on("click", () => setOpen(true))}>
				Show the failure again
			</Button>
		);
});

export default {
	tones: () => (
		<div mix={[vstack({ gap: 3, align: "stretch" }), maxIs("24rem")]}>
			<Toast>
				<Toast.Content>
					<Toast.Title>Monitor paused</Toast.Title>
				</Toast.Content>
			</Toast>
			<Toast color="brand">
				<Toast.Icon>
					<InfoIcon size={16} />
				</Toast.Icon>
				<Toast.Content>
					<Toast.Title>New region available</Toast.Title>
					<Toast.Description>Checks can now run from São Paulo.</Toast.Description>
				</Toast.Content>
			</Toast>
			<Toast color="success">
				<Toast.Icon>
					<CircleCheckIcon size={16} />
				</Toast.Icon>
				<Toast.Content>
					<Toast.Title>Status page published</Toast.Title>
				</Toast.Content>
			</Toast>
			<Toast color="warning">
				<Toast.Icon>
					<TriangleAlertIcon size={16} />
				</Toast.Icon>
				<Toast.Content>
					<Toast.Title>Certificate expires in 7 days</Toast.Title>
				</Toast.Content>
			</Toast>
			<Toast color="danger">
				<Toast.Icon>
					<CircleAlertIcon size={16} />
				</Toast.Icon>
				<Toast.Content>
					<Toast.Title>Couldn't upload checks.yml</Toast.Title>
					<Toast.Description>Unknown key “retires”. Fix it and try again.</Toast.Description>
				</Toast.Content>
			</Toast>
			<Toast>
				<Toast.Loader>
					<Spinner aria-label="Saving" />
				</Toast.Loader>
				<Toast.Content>
					<Toast.Title>Saving monitor</Toast.Title>
				</Toast.Content>
			</Toast>
		</div>
	),
	actionAndCancel: () => <FailedUpload />,
} satisfies Stories;
