/**
 * Client island: the control for an account's picture, where the picture itself opens the file
 * picker and the camera beside it takes a photo. Without script it is a file input and a
 * checkbox; with it, the new picture shows at once, made smaller when the server would refuse it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { isFailure } from "@sdxc/result";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, raw } from "@sdxc/u/general";
import { absolute, flex, flexWrap, hstack, items, relative, shrink, vstack } from "@sdxc/u/layout";
import { bs, circle, is } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";
import { Avatar, Description, FieldError, Label } from "@sdxc/ui";
import { imageFallback } from "@sdxc/ui/mixins";
import { clientEntry, on } from "remix/component";

import type { PhotoTakenEvent } from "~/resources/components/camera-capture";

import { PICTURE_FIELD, REMOVE_PICTURE_FIELD } from "~/app/http/validators/picture";
import { PICTURE_TYPES } from "~/config/pictures";
import { CameraCapture } from "~/resources/components/camera-capture";
import { readPickedPicture } from "~/resources/components/picture-file";
import { splitField } from "~/resources/components/split-field";

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client entry's
 * props are checked against.
 */
export type PictureFieldProps = {
	/** Beside its caption in a settings card, or alone in the middle of a short form. */
	layout: "field" | "centered";
	/** Where the account's current picture is. */
	src: string;
	/** Shown where the picture would be once it is marked to be removed. */
	initials: string;
	/** Whether the account has a picture of its own, which "Remove" takes away. */
	removable: boolean;
	/** Whether "Remove" starts checked, as it was when the form was refused. */
	removing: boolean;
	labels: {
		caption: string;
		/** Says where the picture is shown. */
		hint: string;
		/** Opens the file picker, for an account without a picture and with one. */
		add: string;
		change: string;
		/** Takes the picture away, and takes that back before the form is saved. */
		remove: string;
		keep: string;
		/** The camera button and the dialog it opens. */
		camera: CameraCapture.Labels;
		/** What is wrong with a file this browser cannot use. */
		problems: { type: string; damaged: string };
	};
	/** Why the server refused the last picture, shown until another is chosen. */
	error: string | null;
	/** Whether the file input takes focus on load, as the form's refused field. */
	focusOnLoad: boolean;
};

/** Another input of the same form, by the name it posts under. */
function sibling(input: HTMLInputElement, name: string): HTMLInputElement | null {
	let found = input.form?.elements.namedItem(name);
	return found instanceof HTMLInputElement ? found : null;
}

/** The look of the words beside the picture, with a ring for the hidden input they stand for. */
function pictureAction() {
	return [
		cursor("pointer"),
		text("sm"),
		weight("medium"),
		rounded("sm"),
		hover(raw({ textDecoration: "underline", textUnderlineOffset: "0.2em" })),
		when("&:has(input:focus-visible)", outline({ color: "brand.ring", offset: 2 })),
	];
}

/**
 * Renders the picture with the words that change it, and any error under them. It stacks as a
 * text field does, declared before the columns, so whichever comes first on a page keeps both
 * laid out alike.
 */
export const PictureField = clientEntry(
	import.meta.url,
	function PictureField(handle: Handle<PictureFieldProps>) {
		let inputId = `${handle.id}-input`;
		let hintId = `${handle.id}-hint`;
		let errorId = `${handle.id}-error`;

		let preview: string | null = null;
		let removing = handle.props.removing;
		let error = handle.props.error;

		/** Shows the chosen file, or empties the input and says why it cannot be used. */
		async function choose(input: HTMLInputElement, signal: AbortSignal) {
			preview = null;
			error = null;
			let file = input.files?.[0];
			if (!file) return void handle.update();

			let picked = await readPickedPicture(file);
			if (signal.aborted) return;

			if (isFailure(picked)) {
				input.value = "";
				error = handle.props.labels.problems[picked.error.problem];
				return void handle.update();
			}

			if (picked.data.smaller) {
				let transfer = new DataTransfer();
				transfer.items.add(picked.data.smaller);
				input.files = transfer.files;
			}
			preview = picked.data.preview;
			removing = false;
			let remove = sibling(input, REMOVE_PICTURE_FIELD);
			if (remove) remove.checked = false;
			void handle.update();
		}

		/** Keeps the two controls telling one story: the last one used decides the picture. */
		async function change(event: Event, signal: AbortSignal) {
			if (!(event.target instanceof HTMLInputElement)) return;
			if (event.target.name === PICTURE_FIELD) return await choose(event.target, signal);

			removing = event.target.checked && handle.props.removable;
			if (event.target.checked) {
				preview = null;
				error = null;
				let input = sibling(event.target, PICTURE_FIELD);
				if (input) input.value = "";
			}
			event.target.checked = removing;
			void handle.update();
		}

		/** Puts a photo from the camera where a chosen file would be, so both are sent alike. */
		async function keepPhoto(
			event: PhotoTakenEvent & { currentTarget: HTMLElement },
			signal: AbortSignal,
		) {
			let input = event.currentTarget.querySelector<HTMLInputElement>("input[type=file]");
			if (!input) return;
			let transfer = new DataTransfer();
			transfer.items.add(event.file);
			input.files = transfer.files;
			await choose(input, signal);
		}

		return () => {
			let { src, initials, removable, labels, focusOnLoad } = handle.props;
			let centered = handle.props.layout === "centered";
			let shown = preview ?? (removing ? null : src);
			let hasPicture = preview !== null || (removable && !removing);
			let describedBy = [!centered && hintId, error && errorId].filter(Boolean).join(" ");

			return (
				<div
					mix={[
						vstack({ gap: "0.5rem" }),
						centered ? items("center") : splitField(),
						on<HTMLDivElement, "change">("change", change),
						on<HTMLDivElement, "photo-taken">("photo-taken", keepPhoto),
					]}
				>
					{!centered && <Label htmlFor={inputId}>{labels.caption}</Label>}
					{!centered && (
						<Description id={hintId} data-caption="">
							{labels.hint}
						</Description>
					)}
					<div
						mix={[
							centered ? vstack({ gap: 2, align: "center" }) : hstack({ gap: 4, align: "center" }),
							flexWrap(),
						]}
					>
						<div mix={[relative(), flex(), shrink(0)]}>
							<label
								mix={[
									flex(),
									circle(),
									cursor("pointer"),
									when("&:has(input:focus-visible)", outline({ color: "brand.ring", offset: 2 })),
									when(
										"&:has(input[aria-invalid=true])",
										outline({ color: "danger.ring", offset: 2 }),
									),
								]}
							>
								<input
									type="file"
									id={inputId}
									name={PICTURE_FIELD}
									accept={PICTURE_TYPES.join(",")}
									// oxlint-disable-next-line jsx-a11y/no-autofocus -- Only after a refused picture, so the person lands on the problem.
									autoFocus={focusOnLoad}
									aria-invalid={error ? "true" : undefined}
									aria-describedby={describedBy || undefined}
									mix={[visuallyHidden()]}
								/>
								<Avatar mix={[is("5rem"), bs("5rem"), text("xl")]}>
									{shown && <Avatar.Image src={shown} alt="" mix={[imageFallback()]} />}
									<Avatar.Fallback aria-hidden="true">{initials}</Avatar.Fallback>
								</Avatar>
							</label>
							<CameraCapture
								labels={labels.camera}
								mix={[
									absolute(),
									raw({ insetInlineEnd: "-0.25rem", insetBlockEnd: "-0.25rem" }),
									raw({ display: "grid", placeItems: "center", padding: 0 }),
									is("2rem"),
									bs("2rem"),
									circle(),
									cursor("pointer"),
									bg("var(--ui-bg, Canvas)"),
									fg("neutral"),
									border({ color: "neutral", width: 1 }),
									when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
								]}
							/>
						</div>
						<div mix={[hstack({ gap: 4, align: "center" }), flexWrap()]}>
							<label htmlFor={inputId} mix={[pictureAction(), fg("neutral")]}>
								{hasPicture ? labels.change : labels.add}
							</label>
							{(removable || preview !== null) && (
								<label
									mix={[
										pictureAction(),
										fg("neutral.muted"),
										when("&:has(input:checked) > [data-unchecked]", raw({ display: "none" })),
										when("&:not(:has(input:checked)) > [data-checked]", raw({ display: "none" })),
									]}
								>
									<input
										type="checkbox"
										name={REMOVE_PICTURE_FIELD}
										value="yes"
										aria-label={labels.remove}
										defaultChecked={handle.props.removing}
										mix={[visuallyHidden()]}
									/>
									<span data-unchecked="">{labels.remove}</span>
									<span data-checked="">{labels.keep}</span>
								</label>
							)}
						</div>
					</div>
					{error && (
						<FieldError id={errorId} role="alert">
							{error}
						</FieldError>
					)}
				</div>
			);
		};
	},
);

export default PictureField;
