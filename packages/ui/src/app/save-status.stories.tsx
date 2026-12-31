/**
 * What an editor says about its last save, in each state, beside the Publish button that carries
 * publication's own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { flexWrap, grid, hstack } from "@sdxc/u/layout";
import { text } from "@sdxc/u/typography";

import { Button } from "../components/button.js";

import { SaveStatus } from "./save-status.js";

/** Every string the status shows. */
const LABELS = {
	saving: "Saving…",
	saved: "Saved",
	failed: "Failed",
	retry: "Retry",
	edited: "Edited {time}",
};

/** Holds "Saved" in place, where the decay would otherwise hide it. */
const HOLD_SAVED_MS = 60 * 60 * 1000;

/** One labelled sample, naming the state it shows. */
function StateRow(handle: Handle<{ name: string; children: RemixNode }>) {
	return () => (
		<>
			<span mix={[text("xs"), fg("neutral.muted")]}>{handle.props.name}</span>
			<span mix={[hstack({ gap: 3, align: "center" }), flexWrap("wrap")]}>
				{handle.props.children}
			</span>
		</>
	);
}

export default {
	everyState: () => (
		<div
			mix={[
				grid(),
				css({
					gridTemplateColumns: "max-content minmax(0, 1fr)",
					gap: "0.75rem 1.5rem",
					alignItems: "center",
				}),
			]}
		>
			<StateRow name="Saving">
				<SaveStatus id="status-saving" state="saving" labels={LABELS} />
				<Button size="sm" disabled>
					Publish
				</Button>
			</StateRow>
			<StateRow name="Saved">
				<SaveStatus id="status-saved" state="saved" savedMs={HOLD_SAVED_MS} labels={LABELS} />
				<Button size="sm">Publish</Button>
			</StateRow>
			<StateRow name="Edited">
				<SaveStatus
					id="status-edited"
					editedAt="2026-11-01T14:29:00Z"
					locale="en"
					labels={LABELS}
				/>
				<Button size="sm" isPending>
					Publishing…
				</Button>
			</StateRow>
			<StateRow name="Failed">
				<SaveStatus id="status-failed" state="failed" labels={LABELS} />
				<Button size="sm" disabled>
					Published
				</Button>
			</StateRow>
		</div>
	),
} satisfies Stories;
