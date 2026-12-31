/**
 * Files uploading: one that starts when pressed, one of unknown length, and one done.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { shimmer } from "../animations/index.js";

import { Button } from "./button.js";
import { ProgressBar } from "./progress-bar.js";

/** Points added on each tick. */
const STEP = 4;

/** Milliseconds between ticks, which with {@link STEP} fills the bar in two seconds. */
const TICK_MS = 80;

/** A file's name over its bar, with how far it is at the end of the line. */
function FileRow(handle: Handle<{ name: string; status: string; children: RemixNode }>) {
	return () => (
		<ProgressBar>
			<div mix={hstack({ gap: 2, justify: "between" })}>
				<span mix={[text("sm"), weight("medium"), fg("neutral.emphasis")]}>
					{handle.props.name}
				</span>
				<ProgressBar.ValueLabel>{handle.props.status}</ProgressBar.ValueLabel>
			</div>
			{handle.props.children}
		</ProgressBar>
	);
}

/** Runs one upload from start to end each time its button is pressed. */
export const Upload = clientEntry(import.meta.url, function Upload(handle: Handle) {
	let uploaded = 0;
	let timer: ReturnType<typeof setInterval> | undefined;
	handle.signal.addEventListener("abort", () => clearInterval(timer));

	/** Fills the bar from zero. */
	function start() {
		clearInterval(timer);
		uploaded = 0;
		timer = setInterval(() => {
			uploaded += STEP;
			if (uploaded >= 100) clearInterval(timer);
			void handle.update();
		}, TICK_MS);
		void handle.update();
	}

	return () => (
		<div mix={[vstack({ gap: 4, align: "stretch" }), maxIs("22rem")]}>
			<FileRow name="hero@2x.png" status={`${uploaded}%`}>
				<ProgressBar.Indicator value={uploaded} max={100} aria-label="hero@2x.png upload" />
			</FileRow>
			<Button variant="outline" size="sm" mix={on("click", start)}>
				Upload
			</Button>
		</div>
	);
});

export default {
	amounts: () => (
		<div mix={[vstack({ gap: 5, align: "stretch" }), maxIs("22rem")]}>
			<FileRow name="contract.pdf" status="Waiting">
				<ProgressBar.Indicator value={0} max={100} aria-label="contract.pdf upload" />
			</FileRow>
			<FileRow name="hero@2x.png" status="40%">
				<ProgressBar.Indicator value={40} max={100} aria-label="hero@2x.png upload" />
			</FileRow>
			<FileRow name="changelog.md" status="Done">
				<ProgressBar.Indicator value={100} max={100} aria-label="changelog.md upload" />
			</FileRow>
		</div>
	),
	unknownLength: () => (
		<div mix={maxIs("22rem")}>
			<FileRow name="walkthrough.mp4" status="Transcoding…">
				<ProgressBar.Indicator aria-label="walkthrough.mp4 transcoding" mix={shimmer()} />
			</FileRow>
		</div>
	),
	upload: () => <Upload />,
} satisfies Stories;
