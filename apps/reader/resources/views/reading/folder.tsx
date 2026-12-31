/**
 * One folder as its page draws it: the forms that rename it, make another and delete it, in
 * the row beside its name, and under it the posts of every feed filed there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { FolderPlusIcon, PencilIcon, TrashIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import { boxSizing, flex, gap, items, shrink, vstack } from "@sdxc/u/layout";
import { bs, maxIs, minIs, p } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Alert, Button, Confirm, HeadingScope, LinkButton, Menu } from "@sdxc/ui";
import { Empty } from "@sdxc/ui/app";
import { attrs } from "remix/component";

import type { ListPaging } from "~/app/http/controllers/list-paging";
import type { UserStore } from "~/app/models/user-store";
import type { Timeline as TimelineView } from "~/resources/views/timeline";

import { timelineCopy } from "~/app/http/controllers/timeline-entries";
import { FOLDER_TITLE_FIELD } from "~/app/http/fields";
import { ActionLabel, BAND_FIELD_HEIGHT, PAGE_COLUMN, pageNote } from "~/resources/layouts/app";
import StalePlace from "~/resources/views/reading/stale-place";
import Timeline from "~/resources/views/timeline";
import routes from "~/routes/web";

/** Edge of the marks the header's own controls are drawn with, sized to the words beside them. */
const ACTION_ICON_SIZE = 16;

/**
 * The `id` the rename form's popover answers to, which its trigger names in `commandfor`.
 * It carries the folder so the value is this page's alone.
 *
 * @param folderId - The folder the form renames.
 */
function renameMenuId(folderId: string): string {
	return `rename-${folderId}`;
}

/**
 * The `id` the new-folder form's popover answers to, carrying the folder it was opened
 * from for the reason the rename form's does.
 *
 * @param folderId - The folder whose page the form was opened on.
 */
function createMenuId(folderId: string): string {
	return `new-folder-${folderId}`;
}

/**
 * The `id` the delete prompt answers to, which its trigger names in `commandfor`.
 *
 * @param folderId - The folder the prompt would take away.
 */
function deletePromptId(folderId: string): string {
	return `delete-folder-${folderId}`;
}

/** The field both forms on this page type a folder's name into. */
function nameFieldId(prefix: string, folderId: string): string {
	return `${prefix}-name-${folderId}`;
}

/** The forms that rename and delete the folder, in the row beside its name. */
export function FolderActions(handle: Handle<{ intl: I18n; folder: UserStore.Folder }>) {
	return () => {
		let { folder, intl } = handle.props;

		return (
			<>
				<Button
					commandfor={renameMenuId(folder.id)}
					command="toggle-popover"
					color="neutral"
					variant="ghost"
					size="sm"
					aria-label={intl.t("folders.rename.submit")}
					title={intl.t("folders.rename.submit")}
				>
					{/** A pencil, which is the mark for changing the words on something. */}
					<PencilIcon size={ACTION_ICON_SIZE} />
					<ActionLabel>{intl.t("folders.rename.submit")}</ActionLabel>
				</Button>

				<Menu id={renameMenuId(folder.id)} aria-label={intl.t("folders.rename.legend")}>
					{/**
					 * A field and its submit, which is the one control on this page that needs
					 * two: a name is typed rather than chosen. Without script the popover is
					 * the browser's own and the form is a plain submit, so it works either way.
					 */}
					<form
						method="post"
						action={routes.folders.rename.href({ folderId: folder.id })}
						mix={[attrs({ "data-rmx-document": "" }), flex(), items("center"), gap(2), p(2)]}
					>
						<label htmlFor={nameFieldId("rename", folder.id)} mix={[visuallyHidden()]}>
							{intl.t("folders.name.label")}
						</label>

						<input
							id={nameFieldId("rename", folder.id)}
							type="text"
							name={FOLDER_TITLE_FIELD}
							required
							defaultValue={folder.title}
							placeholder={intl.t("folders.name.placeholder")}
							mix={[
								minIs(0),
								bs(BAND_FIELD_HEIGHT),
								boxSizing("border-box"),
								p(0, 3),
								rounded("lg"),
								border({ color: "neutral.border", width: 1 }),
								bg("neutral.bg"),
								fg("neutral.emphasis"),
								raw({ font: "inherit", fontSize: "0.875rem" }),
							]}
						/>

						<Button type="submit" size="sm" mix={shrink(0)}>
							{intl.t("folders.rename.submit")}
						</Button>
					</form>
				</Menu>

				<Button
					commandfor={createMenuId(folder.id)}
					command="toggle-popover"
					color="neutral"
					variant="ghost"
					size="sm"
					aria-label={intl.t("folders.create.submit")}
					title={intl.t("folders.create.submit")}
				>
					{/** A folder with something being added to it, which is what this makes. */}
					<FolderPlusIcon size={ACTION_ICON_SIZE} />
					<ActionLabel>{intl.t("folders.create.submit")}</ActionLabel>
				</Button>

				<Menu id={createMenuId(folder.id)} aria-label={intl.t("folders.create.legend")}>
					<form
						method="post"
						action={routes.folders.create.href()}
						mix={[attrs({ "data-rmx-document": "" }), flex(), items("center"), gap(2), p(2)]}
					>
						<label htmlFor={nameFieldId("new", folder.id)} mix={[visuallyHidden()]}>
							{intl.t("folders.name.label")}
						</label>

						<input
							id={nameFieldId("new", folder.id)}
							type="text"
							name={FOLDER_TITLE_FIELD}
							required
							placeholder={intl.t("folders.name.placeholder")}
							mix={[
								minIs(0),
								bs(BAND_FIELD_HEIGHT),
								boxSizing("border-box"),
								p(0, 3),
								rounded("lg"),
								border({ color: "neutral.border", width: 1 }),
								bg("neutral.bg"),
								fg("neutral.emphasis"),
								raw({ font: "inherit", fontSize: "0.875rem" }),
							]}
						/>

						<Button type="submit" size="sm" mix={shrink(0)}>
							{intl.t("folders.create.submit")}
						</Button>
					</form>
				</Menu>

				<Button
					commandfor={deletePromptId(folder.id)}
					command="show-modal"
					color="danger"
					variant="ghost"
					size="sm"
					aria-label={intl.t("folders.delete.submit")}
					title={intl.t("folders.delete.submit")}
				>
					<TrashIcon size={ACTION_ICON_SIZE} />
					<ActionLabel>{intl.t("folders.delete.submit")}</ActionLabel>
				</Button>
			</>
		);
	};
}

/** What stands on the page of a folder the reader does not have. */
export function FolderNotFound(handle: Handle<{ intl: I18n }>) {
	return () => {
		let { intl } = handle.props;

		return (
			/** Level 2, since the layout's own page heading is the document's only `h1`. */
			<HeadingScope level={2}>
				<Empty>
					<Empty.Title>{intl.t("folders.notFound.title")}</Empty.Title>
					<Empty.Description>{intl.t("folders.notFound.description")}</Empty.Description>
					<Empty.Action>
						<LinkButton href={routes.reading.index.href()} size="sm">
							{intl.t("folders.notFound.back")}
						</LinkButton>
					</Empty.Action>
				</Empty>
			</HeadingScope>
		);
	};
}

export namespace FolderPage {
	/** One line of copy the page says an action's outcome in, and the tone it wears. */
	export interface Note {
		message: string;
		color: "success" | "warning";
	}

	export interface Props {
		intl: I18n;
		folder: UserStore.Folder;
		entries: TimelineView.Entry[];
		/** Where this page sits in the list, and the ways off both ends of it. */
		placement: ListPaging.Placement;
		/** Whether a row carries the mark that keeps a post. */
		saving: boolean;
		/** Whether whoever is here may change the folder. */
		changes: boolean;
		/** What the last action did, or `null` for an ordinary visit. */
		note: Note | null;
		/** Whether the place asked for is gone, so the newest page is shown instead. */
		isStale: boolean;
	}
}

/** Renders the posts of one folder under its header, and the prompt that deletes it. */
export default function FolderPage(handle: Handle<FolderPage.Props>) {
	return () => {
		let { changes, entries, folder, intl, isStale, note, placement, saving } = handle.props;

		return (
			<div mix={[vstack({ gap: 6 })]}>
				{/**
				 * What deleting the folder does, which is nothing to any post: the feeds come back
				 * unfiled and everything in them stays.
				 */}
				{changes && (
					<HeadingScope level={2}>
						<Confirm id={deletePromptId(folder.id)}>
							<Confirm.Form
								action={routes.folders.delete.href({ folderId: folder.id })}
								/**
								 * Letting go of a folder is left to the browser to navigate, so the queue it
								 * answers with arrives as a new document and this prompt goes with the old
								 * one.
								 */
								data-rmx-document=""
							>
								<input type="hidden" name="_method" value="DELETE" />
								<Confirm.Header>
									<Confirm.Title>{intl.t("folders.delete.title")}</Confirm.Title>
									<Confirm.Description>
										{intl.t("folders.delete.confirm", { title: folder.title })}
									</Confirm.Description>
								</Confirm.Header>
								<Confirm.Footer>
									<Confirm.Cancel>{intl.t("folders.delete.cancel")}</Confirm.Cancel>
									<Confirm.Action>{intl.t("folders.delete.submit")}</Confirm.Action>
								</Confirm.Footer>
							</Confirm.Form>
						</Confirm>
					</HeadingScope>
				)}

				{note && (
					<Alert color={note.color} mix={pageNote()}>
						<Alert.Description>{note.message}</Alert.Description>
					</Alert>
				)}

				{isStale && <StalePlace intl={intl} href={routes.folder.href({ folder: folder.id })} />}

				{entries.length > 0 ? (
					<Timeline entries={entries} copy={timelineCopy(intl)} saving={saving} {...placement} />
				) : (
					/** Level 2, since the layout's own page heading is the document's only `h1`. */
					<HeadingScope level={2}>
						<Empty mix={[maxIs(PAGE_COLUMN), text("sm")]}>
							<Empty.Title>{intl.t("folders.empty.title")}</Empty.Title>
							<Empty.Description>{intl.t("folders.empty.description")}</Empty.Description>
						</Empty>
					</HeadingScope>
				)}
			</div>
		);
	};
}
