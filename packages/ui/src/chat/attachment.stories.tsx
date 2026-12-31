/**
 * Files on a message: a strip of cards in every state whose first card opens a dialog, a photo,
 * and an upload that failed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import {
	DownloadIcon,
	FileIcon,
	FileSpreadsheetIcon,
	FileTextIcon,
	ImageIcon,
	RefreshCwIcon,
	RotateCwIcon,
	TrashIcon,
} from "@sdxc/icons";
import { is, maxIs } from "@sdxc/u/size";

import { Dialog } from "../components/dialog.js";
import { storyPhoto } from "../test/story-page.js";

import { Attachment } from "./attachment.js";
import { attachmentTrigger } from "./mixins/attachment-trigger.js";

/** The strip as an island, since pressing the whole first card takes script. */
export const AttachmentStrip = clientEntry(import.meta.url, function AttachmentStrip() {
	return () => (
		<>
			<Attachment.Group aria-label="Attachments on this message" mix={[maxIs("34rem")]}>
				<Attachment.Trigger commandfor="attachment-dialog" mix={[is("17rem"), attachmentTrigger()]}>
					<Attachment state="done">
						<Attachment.Media>
							<FileTextIcon aria-hidden="true" />
						</Attachment.Media>
						<Attachment.Content>
							<Attachment.Title>q3-board-review.pdf</Attachment.Title>
							<Attachment.Description>2.4 MB · 18 pages</Attachment.Description>
						</Attachment.Content>
						<Attachment.Actions>
							<Attachment.Action aria-label="Download q3-board-review.pdf">
								<DownloadIcon />
							</Attachment.Action>
						</Attachment.Actions>
					</Attachment>
				</Attachment.Trigger>

				<Attachment state="uploading" mix={[is("17rem")]}>
					<Attachment.Media>
						<ImageIcon aria-hidden="true" />
					</Attachment.Media>
					<Attachment.Content>
						<Attachment.Title state="uploading">launch-hero@2x.png</Attachment.Title>
						<Attachment.Description>6.1 MB · 68% uploaded</Attachment.Description>
					</Attachment.Content>
				</Attachment>

				<Attachment state="processing" mix={[is("17rem")]}>
					<Attachment.Media>
						<FileSpreadsheetIcon aria-hidden="true" />
					</Attachment.Media>
					<Attachment.Content>
						<Attachment.Title state="processing">renewals-2026.csv</Attachment.Title>
						<Attachment.Description>Checking 12,480 rows</Attachment.Description>
					</Attachment.Content>
				</Attachment>

				<Attachment state="error" mix={[is("17rem")]}>
					<Attachment.Media>
						<FileTextIcon aria-hidden="true" />
					</Attachment.Media>
					<Attachment.Content>
						<Attachment.Title>contract-final.docx</Attachment.Title>
						<Attachment.Description>Over the 25 MB limit</Attachment.Description>
					</Attachment.Content>
					<Attachment.Actions>
						<Attachment.Action
							aria-label="Retry contract-final.docx"
							color="danger"
							variant="ghost"
						>
							<RefreshCwIcon />
						</Attachment.Action>
						<Attachment.Action
							aria-label="Remove contract-final.docx"
							color="danger"
							variant="ghost"
						>
							<TrashIcon />
						</Attachment.Action>
					</Attachment.Actions>
				</Attachment>
			</Attachment.Group>

			<Dialog id="attachment-dialog" aria-labelledby="attachment-dialog-title">
				<Dialog.Header>
					<Dialog.Title id="attachment-dialog-title">q3-board-review.pdf</Dialog.Title>
					<Dialog.Description>
						The card opened this. Pressing the download button inside it did not.
					</Dialog.Description>
				</Dialog.Header>
				<Dialog.Close commandfor="attachment-dialog" aria-label="Close" />
			</Dialog>
		</>
	);
});

export default {
	everyState: () => <AttachmentStrip />,
	photo: () => (
		<Attachment state="done" mix={[maxIs("20rem")]}>
			<Attachment.Media>
				<img src={storyPhoto(200, 160, 160)} alt="" />
			</Attachment.Media>
			<Attachment.Content>
				<Attachment.Title>harbour-at-dusk.jpg</Attachment.Title>
				<Attachment.Description>3.2 MB · 4032 × 3024</Attachment.Description>
			</Attachment.Content>
		</Attachment>
	),
	uploadFailed: () => (
		<Attachment state="error" mix={[maxIs("26rem")]}>
			<Attachment.Media>
				<FileIcon aria-hidden="true" />
			</Attachment.Media>
			<Attachment.Content>
				<Attachment.Title>quarterly-report.pdf</Attachment.Title>
				<Attachment.Description>
					Upload failed. Check your connection and try again.
				</Attachment.Description>
			</Attachment.Content>
			<Attachment.Actions>
				<Attachment.Action aria-label="Retry uploading quarterly-report.pdf">
					<RotateCwIcon />
				</Attachment.Action>
			</Attachment.Actions>
		</Attachment>
	),
} satisfies Stories;
