/**
 * A CSV importer that waits for a file, and the trigger's variants, sizes and disabled state.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { FolderIcon, PaperclipIcon, UploadIcon } from "@sdxc/icons";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";

import { Button } from "../components/button.js";
import { Description } from "../components/description.js";
import { Header } from "../components/header.js";
import { Item } from "../components/item.js";
import { Separator } from "../components/separator.js";

import { FileTrigger } from "./file-trigger.js";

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

/** A contacts importer, hydrated so the chosen file decides whether import is available. */
export const ContactsImport = clientEntry(import.meta.url, function ContactsImport(handle: Handle) {
	let chosen: File | null = null;

	/**
	 * Reads the picked file, which is what the submit below waits for; the input's
	 * `change` bubbles to the trigger's label, so the file input is the event's target.
	 */
	function readChoice(event: Event) {
		if (!(event.target instanceof HTMLInputElement)) return;
		chosen = event.target.files?.[0] ?? null;
		void handle.update();
	}

	return () => (
		<div mix={[vstack({ gap: 3, align: "stretch" }), is("100%"), maxIs("26rem")]}>
			<Header>Import contacts</Header>

			<div mix={[hstack({ gap: 2, align: "center" })]}>
				<FileTrigger
					name="contacts"
					accept=".csv,text/csv"
					mix={[on<HTMLLabelElement, "change">("change", readChoice)]}
				>
					<UploadIcon aria-hidden="true" />
					Choose a CSV
				</FileTrigger>

				<FileTrigger
					name="vcards"
					acceptDirectory
					variant="outline"
					color="neutral"
					mix={[on<HTMLLabelElement, "change">("change", readChoice)]}
				>
					<FolderIcon aria-hidden="true" />
					Choose a vCard folder
				</FileTrigger>
			</div>

			<Description>
				The first row is read as the header. Columns named email and name are matched automatically;
				everything else is offered for mapping on the next step.
			</Description>

			<Separator />

			{chosen === null ? (
				<Description>Nothing chosen yet.</Description>
			) : (
				<Item>
					<Item.Content>
						<Item.Title>{chosen.name}</Item.Title>
						<Item.Description>{formatFileSize(chosen.size)}</Item.Description>
					</Item.Content>
				</Item>
			)}

			<div mix={[hstack({ gap: 2, align: "center", justify: "end" })]}>
				<Button type="submit" disabled={chosen === null}>
					Import
				</Button>
			</div>
		</div>
	);
});

export default {
	importContacts: () => <ContactsImport />,
	variants: () => (
		<div mix={[hstack({ gap: 2, align: "center" }), flexWrap()]}>
			<FileTrigger name="solid">Neutral solid</FileTrigger>
			<FileTrigger name="outline" variant="outline">
				Neutral outline
			</FileTrigger>
			<FileTrigger name="brand" color="brand">
				Brand solid
			</FileTrigger>
			<FileTrigger name="attachments" multiple color="brand" variant="outline">
				<PaperclipIcon aria-hidden="true" />
				Attach files
			</FileTrigger>
			<FileTrigger
				name="folder"
				acceptDirectory
				variant="outline"
				aria-label="Choose a folder to import"
			>
				<FolderIcon aria-hidden="true" />
			</FileTrigger>
			<FileTrigger name="disabled" disabled>
				Disabled
			</FileTrigger>
		</div>
	),
	sizes: () => (
		<div mix={[hstack({ gap: 2, align: "center" })]}>
			<FileTrigger name="small" size="sm">
				<UploadIcon aria-hidden="true" />
				Small
			</FileTrigger>
			<FileTrigger name="medium" size="md">
				<UploadIcon aria-hidden="true" />
				Medium
			</FileTrigger>
			<FileTrigger name="large" size="lg">
				<UploadIcon aria-hidden="true" />
				Large
			</FileTrigger>
		</div>
	),
} satisfies Stories;
