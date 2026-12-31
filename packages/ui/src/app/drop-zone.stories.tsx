/**
 * A drop zone that queues the files it gets, one with only an icon, a required one, and one
 * that is disabled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { ImageIcon, XIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { Header } from "../components/header.js";
import { Item } from "../components/item.js";

import { DragSession } from "./behaviors/drag-session.js";
import { DropZone } from "./drop-zone.js";
import { Empty } from "./empty.js";
import { dropZone } from "./mixins/drop-zone.js";

/** A byte count with the largest unit it fills, such as "2.4 MB". */
function formatFileSize(bytes: number): string {
	let units = ["byte", "kilobyte", "megabyte", "gigabyte"];
	let power = bytes < 1 ? 0 : Math.min(Math.floor(Math.log2(bytes) / 10), units.length - 1);
	return new Intl.NumberFormat("en-US", {
		style: "unit",
		unit: units[power],
		unitDisplay: "short",
		maximumFractionDigits: 1,
	}).format(bytes / 1024 ** power);
}

/** A photo upload panel, hydrated so a real drag lands in the queue below it. */
export const PhotoQueue = clientEntry(import.meta.url, function PhotoQueue(handle: Handle) {
	let session = new DragSession();
	let queued: File[] = [];

	/** Adds whatever arrived, from a drop or from the picker, to the pending queue. */
	function queueFiles(files: readonly File[]) {
		queued = [...queued, ...files];
		void handle.update();
	}

	/** Takes one file back out of the queue before anything is uploaded. */
	function removeFile(index: number) {
		queued = queued.filter((_file, position) => position !== index);
		void handle.update();
	}

	return () => (
		<div mix={[vstack({ gap: 3, align: "stretch" }), is("100%"), maxIs("26rem")]}>
			<Header>Product photos</Header>
			<DropZone
				name="photos"
				accept="image/png, image/jpeg, image/webp"
				multiple
				mix={[
					dropZone(session),
					on<HTMLLabelElement, "ui:drop-files">("ui:drop-files", (event) =>
						queueFiles(event.files),
					),
					on<HTMLLabelElement, "change">("change", (event) => {
						if (!(event.target instanceof HTMLInputElement)) return;
						queueFiles([...(event.target.files ?? [])]);
					}),
				]}
			>
				<ImageIcon aria-hidden="true" />
				<span mix={[text("sm"), weight("medium"), fg("neutral.emphasis")]}>
					Drag photos here, or click to browse
				</span>
				<span mix={[text("xs")]}>PNG, JPEG or WebP · up to 10 MB each</span>
			</DropZone>
			{queued.length === 0 ? (
				<Empty>
					<Empty.Title>No photos queued</Empty.Title>
					<Empty.Description>
						Whatever you drop in shows up here before it uploads.
					</Empty.Description>
				</Empty>
			) : (
				<div mix={[vstack({ gap: 2, align: "stretch" })]}>
					{queued.map((file, index) => (
						<Item key={`${file.name}-${String(index)}`}>
							<Item.Content>
								<Item.Title>{file.name}</Item.Title>
								<Item.Description>{formatFileSize(file.size)}</Item.Description>
							</Item.Content>
							<Item.Actions>
								<Button
									variant="ghost"
									color="neutral"
									aria-label={`Remove ${file.name}`}
									mix={[on<HTMLButtonElement, "click">("click", () => removeFile(index))]}
								>
									<XIcon />
								</Button>
							</Item.Actions>
						</Item>
					))}
				</div>
			)}
		</div>
	);
});

export default {
	queueFiles: () => <PhotoQueue />,
	iconOnly: () => (
		<DropZone name="avatar" accept="image/png, image/jpeg" aria-label="Choose a profile photo">
			<ImageIcon aria-hidden="true" />
		</DropZone>
	),
	required: () => (
		<DropZone name="documents" multiple accept="application/pdf" required>
			<p>Drop the signed contracts here, PDF only</p>
		</DropZone>
	),
	disabled: () => (
		<DropZone name="archive" disabled>
			<ImageIcon aria-hidden="true" />
			<p>Uploads are paused while your plan is over its storage</p>
		</DropZone>
	),
} satisfies Stories;
