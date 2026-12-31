/**
 * One label as its page draws it: the forms that rename and delete it, in the row beside its
 * name, and under it the kept posts that carry it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { PencilIcon, TrashIcon } from "@sdxc/icons";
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
import { TAG_NAME_FIELD } from "~/app/http/fields";
import { ActionLabel, BAND_FIELD_HEIGHT, PAGE_COLUMN, pageNote } from "~/resources/layouts/app";
import StalePlace from "~/resources/views/reading/stale-place";
import Timeline from "~/resources/views/timeline";
import routes from "~/routes/web";

/** Edge of the marks the header's own controls are drawn with, sized to the words beside them. */
const ACTION_ICON_SIZE = 16;

/** The `id` the rename form's popover answers to, which its trigger names in `commandfor`. */
function renameMenuId(tagId: string): string {
	return `rename-tag-${tagId}`;
}

/** The `id` the delete prompt answers to, which its trigger names in `commandfor`. */
function deletePromptId(tagId: string): string {
	return `delete-tag-${tagId}`;
}

/** The forms that rename and delete the label, in the row beside its name. */
export function TagActions(handle: Handle<{ intl: I18n; tag: UserStore.Tag }>) {
	return () => {
		let { intl, tag } = handle.props;

		return (
			<>
				<Button
					commandfor={renameMenuId(tag.id)}
					command="toggle-popover"
					color="neutral"
					variant="ghost"
					size="sm"
					aria-label={intl.t("tags.rename.submit")}
					title={intl.t("tags.rename.submit")}
				>
					{/** A pencil, which is the mark for changing the words on something. */}
					<PencilIcon size={ACTION_ICON_SIZE} />
					<ActionLabel>{intl.t("tags.rename.submit")}</ActionLabel>
				</Button>

				<Menu id={renameMenuId(tag.id)} aria-label={intl.t("tags.rename.legend")}>
					{/**
					 * A field and its submit, which is the one control on this page that needs
					 * two: a name is typed rather than chosen. Without script the popover is the
					 * browser's own and the form is a plain submit, so it works either way.
					 */}
					<form
						method="post"
						action={routes.tags.rename.href({ tagId: tag.id })}
						mix={[attrs({ "data-rmx-document": "" }), flex(), items("center"), gap(2), p(2)]}
					>
						<label htmlFor={`rename-name-${tag.id}`} mix={[visuallyHidden()]}>
							{intl.t("tags.name.label")}
						</label>

						<input
							id={`rename-name-${tag.id}`}
							type="text"
							name={TAG_NAME_FIELD}
							required
							defaultValue={tag.name}
							placeholder={intl.t("tags.name.placeholder")}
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
							{intl.t("tags.rename.submit")}
						</Button>
					</form>
				</Menu>

				<Button
					commandfor={deletePromptId(tag.id)}
					command="show-modal"
					color="danger"
					variant="ghost"
					size="sm"
					aria-label={intl.t("tags.delete.submit")}
					title={intl.t("tags.delete.submit")}
				>
					<TrashIcon size={ACTION_ICON_SIZE} />
					<ActionLabel>{intl.t("tags.delete.submit")}</ActionLabel>
				</Button>
			</>
		);
	};
}

/** What stands on the page of a label the reader does not have. */
export function TagNotFound(handle: Handle<{ intl: I18n }>) {
	return () => {
		let { intl } = handle.props;

		return (
			/** Level 2, since the layout's own page heading is the document's only `h1`. */
			<HeadingScope level={2}>
				<Empty>
					<Empty.Title>{intl.t("tags.notFound.title")}</Empty.Title>
					<Empty.Description>{intl.t("tags.notFound.description")}</Empty.Description>
					<Empty.Action>
						<LinkButton href={routes.saved.href()} size="sm">
							{intl.t("tags.notFound.back")}
						</LinkButton>
					</Empty.Action>
				</Empty>
			</HeadingScope>
		);
	};
}

export namespace TagPage {
	/** One line of copy the page says an action's outcome in, and the tone it wears. */
	export interface Note {
		message: string;
		color: "success" | "warning";
	}

	export interface Props {
		intl: I18n;
		tag: UserStore.Tag;
		/** How many posts carry the label, on this page and on every other. */
		count: number;
		entries: TimelineView.Entry[];
		/** Where this page sits in the list, and the ways off both ends of it. */
		placement: ListPaging.Placement;
		/** Whether each row carries the mark that keeps a post, which goes with saving. */
		saving: boolean;
		/** What the strip of labels under each post prints. */
		tagging: TimelineView.Tagging;
		/** Whether whoever is here may change the label. */
		changes: boolean;
		/** What the last action did, or `null` for an ordinary visit. */
		note: Note | null;
		/** Whether the place asked for is gone, so the newest page is shown instead. */
		isStale: boolean;
	}
}

/** Renders the posts of one label under its header, and the prompt that deletes it. */
export default function TagPage(handle: Handle<TagPage.Props>) {
	return () => {
		let { changes, count, entries, intl, isStale, note, placement, saving, tag, tagging } =
			handle.props;

		return (
			<div mix={[vstack({ gap: 6 })]}>
				{/**
				 * What deleting the label does, which is nothing to any post: they stop carrying
				 * it and stay kept. How many that is is the only consequence there is, so it is
				 * the whole of what the prompt says.
				 */}
				{changes && (
					<HeadingScope level={2}>
						<Confirm id={deletePromptId(tag.id)}>
							<Confirm.Form
								action={routes.tags.delete.href({ tagId: tag.id })}
								data-rmx-document=""
							>
								<input type="hidden" name="_method" value="DELETE" />
								<Confirm.Header>
									<Confirm.Title>{intl.t("tags.delete.title")}</Confirm.Title>
									<Confirm.Description>
										{intl.t("tags.delete.confirm", { name: tag.name, count })}
									</Confirm.Description>
								</Confirm.Header>
								<Confirm.Footer>
									<Confirm.Cancel>{intl.t("tags.delete.cancel")}</Confirm.Cancel>
									<Confirm.Action>{intl.t("tags.delete.submit")}</Confirm.Action>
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

				{isStale && <StalePlace intl={intl} href={routes.tag.href({ tag: tag.id })} />}

				{entries.length > 0 ? (
					<Timeline
						entries={entries}
						copy={timelineCopy(intl)}
						saving={saving}
						tagging={tagging}
						{...placement}
					/>
				) : (
					/** Level 2, since the layout's own page heading is the document's only `h1`. */
					<HeadingScope level={2}>
						<Empty mix={[maxIs(PAGE_COLUMN), text("sm")]}>
							<Empty.Title>{intl.t("tags.empty.title")}</Empty.Title>
							<Empty.Description>{intl.t("tags.empty.description")}</Empty.Description>
						</Empty>
					</HeadingScope>
				)}
			</div>
		);
	};
}
