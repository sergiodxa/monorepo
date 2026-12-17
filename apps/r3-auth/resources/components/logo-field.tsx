/**
 * Client island: the control for an app's logo, where the logo itself opens the file picker.
 * Without script it is a file input and a checkbox; with it, the chosen logo shows at once, and
 * one too large for the server is made smaller, still whole, before it is sent.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ImageIcon, ImageUpIcon } from "@sdxc/icons";
import { isFailure } from "@sdxc/result";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, raw } from "@sdxc/u/general";
import { absolute, flex, flexWrap, hstack, relative, shrink, vstack } from "@sdxc/u/layout";
import { bs, circle, fit, is } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";
import { Description, FieldError, Label, Logo } from "@sdxc/ui";
import { imageFallback } from "@sdxc/ui/mixins";
import { clientEntry, on } from "remix/component";

import { LOGO_FIELD, REMOVE_LOGO_FIELD } from "~/app/http/validators/picture";
import { PICTURE_TYPES } from "~/config/pictures";
import { readPickedLogo } from "~/resources/components/picture-file";
import { splitField } from "~/resources/components/split-field";

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client entry's
 * props are checked against.
 */
export type LogoFieldProps = {
	/** Where the app's current logo is, or `null` when it has none. */
	src: string | null;
	/** The app's initial, shown where a logo would be; empty for an app without a name yet. */
	initial: string;
	/** Whether "Remove" starts checked, as it was when the form was refused. */
	removing: boolean;
	labels: {
		caption: string;
		/** Says where the logo is shown. */
		hint: string;
		/** Opens the file picker, for an app without a logo and with one. */
		add: string;
		change: string;
		/** Takes the logo away, and takes that back before the form is saved. */
		remove: string;
		keep: string;
		/** What is wrong with a file this browser cannot use. */
		problems: { type: string; damaged: string };
	};
	/** Why the server refused the last logo, shown until another is chosen. */
	error: string | null;
	/** Whether the file input takes focus on load, as the form's refused field. */
	focusOnLoad: boolean;
};

/** Another input of the same form, by the name it posts under. */
function sibling(input: HTMLInputElement, name: string): HTMLInputElement | null {
	let found = input.form?.elements.namedItem(name);
	return found instanceof HTMLInputElement ? found : null;
}

/** The look of the words beside the logo, with a ring for the hidden input they stand for. */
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
 * Renders the logo with the words that change it, and any error under them. It stacks as a text
 * field does, declared before the columns, so whichever comes first on a page keeps both laid
 * out alike.
 */
export const LogoField = clientEntry(
	import.meta.url,
	function LogoField(handle: Handle<LogoFieldProps>) {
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

			let picked = await readPickedLogo(file);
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
			let remove = sibling(input, REMOVE_LOGO_FIELD);
			if (remove) remove.checked = false;
			void handle.update();
		}

		/** Keeps the two controls telling one story: the last one used decides the logo. */
		async function change(event: Event, signal: AbortSignal) {
			if (!(event.target instanceof HTMLInputElement)) return;
			if (event.target.name === LOGO_FIELD) return await choose(event.target, signal);

			removing = event.target.checked && handle.props.src !== null;
			if (event.target.checked) {
				preview = null;
				error = null;
				let input = sibling(event.target, LOGO_FIELD);
				if (input) input.value = "";
			}
			event.target.checked = removing;
			void handle.update();
		}

		return () => {
			let { src, initial, labels, focusOnLoad } = handle.props;
			let shown = preview ?? (removing ? null : src);
			let hasPicture = shown !== null;
			let describedBy = [hintId, error && errorId].filter(Boolean).join(" ");

			return (
				<div
					mix={[
						vstack({ gap: "0.5rem" }),
						splitField(),
						on<HTMLDivElement, "change">("change", change),
					]}
				>
					<Label htmlFor={inputId}>{labels.caption}</Label>
					<Description id={hintId} data-caption="">
						{labels.hint}
					</Description>
					<div mix={[hstack({ gap: 4, align: "center" }), flexWrap()]}>
						<label
							mix={[
								relative(),
								flex(),
								shrink(0),
								rounded("lg"),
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
								name={LOGO_FIELD}
								accept={PICTURE_TYPES.join(",")}
								// oxlint-disable-next-line jsx-a11y/no-autofocus -- Only after a refused logo, so the person lands on the problem.
								autoFocus={focusOnLoad}
								aria-invalid={error ? "true" : undefined}
								aria-describedby={describedBy}
								mix={[visuallyHidden()]}
							/>
							<Logo mix={[is("5rem"), bs("5rem"), text("xl")]}>
								{shown && <Logo.Image src={shown} alt="" mix={[imageFallback(), fit("contain")]} />}
								<Logo.Fallback aria-hidden="true">
									{initial || <ImageIcon size={24} />}
								</Logo.Fallback>
							</Logo>
							<span
								aria-hidden="true"
								mix={[
									absolute(),
									raw({ insetInlineEnd: "-0.25rem", insetBlockEnd: "-0.25rem" }),
									raw({ display: "grid", placeItems: "center" }),
									is("2rem"),
									circle(),
									bg("var(--ui-bg, Canvas)"),
									fg("neutral"),
									border({ color: "neutral", width: 1 }),
								]}
							>
								<ImageUpIcon size={16} />
							</span>
						</label>
						<div mix={[hstack({ gap: 4, align: "center" }), flexWrap()]}>
							<label htmlFor={inputId} mix={[pictureAction(), fg("neutral")]}>
								{hasPicture ? labels.change : labels.add}
							</label>
							{(src !== null || preview !== null) && (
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
										name={REMOVE_LOGO_FIELD}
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

export default LogoField;
