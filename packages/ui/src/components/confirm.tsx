/**
 * A confirmation prompt built from parts over {@link AlertDialog}: the root wires the
 * heading and description ids and the panel's `id` into every control, a `.Form` turns
 * confirming into a real submission, and a `.Phrase` holds a big irreversible action
 * until its name is typed. The confirming control defaults to the danger tone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { mergeMix } from "@sdxc/u/general";
import { flex, flexCol, gap, vstack } from "@sdxc/u/layout";

import { confirmPhrase } from "../mixins/confirm-phrase.js";

import type { Button } from "./button.js";

import { AlertDialog } from "./alert-dialog.js";
import { Input } from "./input.js";
import { Label } from "./label.js";

/** Semantic color role {@link Confirm} falls back to when `color` is omitted. */
const DEFAULT_COLOR: Button.Color = "danger";

/** HTTP method a {@link Confirm.Form} falls back to when `method` is omitted. */
const DEFAULT_METHOD = "post";

/**
 * Column gap the form re-declares, matching the panel's own child gap: the form becomes
 * the panel's single child, so without it the header and footer would lose their spacing.
 */
const PANEL_GAP = 6;

/** Characters a `pattern` (compiled with the `v` flag) reads as syntax, escaped to match literally. */
const PATTERN_SYNTAX = /[\\^$.*+?()[\]{}|/]/g;

/**
 * Prop types for {@link Confirm} and its parts.
 */
export namespace Confirm {
	/** What the root shares with its parts. */
	export interface Context {
		/** The panel's `id`, which Cancel and Action close. */
		id: string;
		color: Button.Color;
		/** The id {@link Confirm.Title} takes, which names the panel. */
		titleId: string;
		/** The id {@link Confirm.Description} takes, which describes the panel. */
		descriptionId: string;
		/** The id the phrase field takes. */
		phraseId: string;
	}

	/** What a {@link Confirm.Form} shares with the confirming control. */
	export interface FormContext {
		submits: true;
	}

	/**
	 * Every {@link AlertDialog} attribute, with a required `id` a trigger elsewhere targets
	 * through `commandfor`/`command="show-modal"`, plus the confirming control's colour.
	 */
	export interface Props extends Omit<AlertDialog.Props, "id"> {
		id: string;
		/** @default {@link DEFAULT_COLOR} */
		color?: Button.Color;
	}

	/** Every native `<form>` attribute; `method` defaults to `"post"`, since a confirmed action changes state. */
	export interface FormProps extends Omit<TagProps<"form">, "method"> {
		method?: "get" | "post";
	}

	/** Every native `<input>` attribute's essentials for the phrase field, and its label as children. */
	export interface PhraseProps extends Omit<TagProps<"div">, "children"> {
		/** The exact text that unlocks the confirming control, compared case-sensitively. */
		value: string;
		/** Name the typed text submits under inside a {@link Confirm.Form}, so the server can check it again. */
		name?: string;
		/** The field's label, such as `Type "acme" to confirm`. */
		children: TagProps<"label">["children"];
	}
}

/**
 * Renders the {@link AlertDialog} panel, named by its {@link Confirm.Title} and described by its
 * {@link Confirm.Description} through generated ids. Focus opens on {@link Confirm.Cancel}, or on
 * a {@link Confirm.Phrase} field, which comes first in the panel.
 *
 * @param handle Runtime handle carrying the panel's props and this instance's stable identifier.
 * @returns The render function producing the panel.
 * @example
 * <Button commandfor="confirm-delete" command="show-modal" color="danger">Delete project</Button>
 * <Confirm id="confirm-delete">
 * 	<Confirm.Header>
 * 		<Confirm.Title>Delete project?</Confirm.Title>
 * 		<Confirm.Description>Its monitors and their history are deleted.</Confirm.Description>
 * 	</Confirm.Header>
 * 	<Confirm.Footer>
 * 		<Confirm.Cancel>Cancel</Confirm.Cancel>
 * 		<Confirm.Action>Delete</Confirm.Action>
 * 	</Confirm.Footer>
 * </Confirm>
 */
export function Confirm(handle: Handle<Confirm.Props, Confirm.Context>) {
	return () => {
		let {
			id,
			color = DEFAULT_COLOR,
			"aria-labelledby": ariaLabelledBy,
			"aria-describedby": ariaDescribedBy,
			...rest
		} = handle.props;
		let titleId = `${handle.id}-title`;
		let descriptionId = `${handle.id}-description`;
		handle.context.set({ id, color, titleId, descriptionId, phraseId: `${handle.id}-phrase` });

		return (
			<AlertDialog
				{...rest}
				id={id}
				aria-labelledby={ariaLabelledBy ?? titleId}
				aria-describedby={ariaDescribedBy ?? descriptionId}
			/>
		);
	};
}

/**
 * Turns confirming into a real submission: the panel's parts go inside, the confirming control
 * becomes its submit button, and hidden inputs (a CSRF token, the record's id) go in as children.
 *
 * @param handle Runtime handle carrying the host `<form>`'s props.
 * @returns The render function producing the form.
 * @example
 * <Confirm.Form action={revokeUrl}>
 * 	<input type="hidden" name="csrf" value={token} />
 * 	<Confirm.Header><Confirm.Title>Revoke this session?</Confirm.Title></Confirm.Header>
 * 	<Confirm.Footer><Confirm.Cancel>Cancel</Confirm.Cancel><Confirm.Action>Revoke</Confirm.Action></Confirm.Footer>
 * </Confirm.Form>
 */
Confirm.Form = function ConfirmForm(handle: Handle<Confirm.FormProps, Confirm.FormContext>) {
	return () => {
		let { method = DEFAULT_METHOD, mix, ...rest } = handle.props;
		handle.context.set({ submits: true });
		return (
			<form
				data-slot="confirm-form"
				{...rest}
				method={method}
				mix={mergeMix([flex(), flexCol(), gap(PANEL_GAP)], mix)}
			/>
		);
	};
};

/**
 * The column stacking the title and description.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the header.
 */
Confirm.Header = function ConfirmHeader(handle: Handle<AlertDialog.HeaderProps>) {
	return () => <AlertDialog.Header {...handle.props} />;
};

/**
 * The panel's heading, which names it.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 */
Confirm.Title = function ConfirmTitle(handle: Handle<AlertDialog.TitleProps>) {
	return () => {
		let context = handle.context.get(Confirm) as Confirm.Context | undefined;
		return <AlertDialog.Title id={context?.titleId} {...handle.props} />;
	};
};

/**
 * The supporting copy under the title, which describes the panel.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the description.
 */
Confirm.Description = function ConfirmDescription(handle: Handle<AlertDialog.DescriptionProps>) {
	return () => {
		let context = handle.context.get(Confirm) as Confirm.Context | undefined;
		return <AlertDialog.Description id={context?.descriptionId} {...handle.props} />;
	};
};

/**
 * The type-to-confirm field: its label, then an input that keeps the confirming control
 * disabled until the phrase matches. Reserve it for deleting something large.
 *
 * @param handle Runtime handle carrying the wrapper's props, the phrase and the label.
 * @returns The render function producing the field.
 * @example <Confirm.Phrase value="acme" name="confirmation">Type "acme" to confirm</Confirm.Phrase>
 */
Confirm.Phrase = function ConfirmPhraseField(handle: Handle<Confirm.PhraseProps>) {
	return () => {
		let { value, name, children, mix, ...rest } = handle.props;
		let context = handle.context.get(Confirm) as Confirm.Context | undefined;
		let id = context?.phraseId ?? `${handle.id}-phrase`;
		return (
			<div
				data-slot="confirm-phrase"
				{...rest}
				mix={mergeMix([vstack({ gap: 1.5, align: "stretch" })], mix)}
			>
				<Label htmlFor={id}>{children}</Label>
				<ConfirmPhrase id={id} value={value} name={name} />
			</div>
		);
	};
};

/**
 * The end-aligned row holding Cancel, then the confirming control.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the row.
 */
Confirm.Footer = function ConfirmFooter(handle: Handle<AlertDialog.FooterProps>) {
	return () => <AlertDialog.Footer {...handle.props} />;
};

/**
 * Backs out without confirming, closing the panel. It takes focus when the panel opens, so
 * Enter on a destructive prompt starts on the safe choice.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the control.
 */
Confirm.Cancel = function ConfirmCancel(
	handle: Handle<Omit<AlertDialog.CancelProps, "commandfor">>,
) {
	return () => {
		let context = handle.context.get(Confirm) as Confirm.Context | undefined;
		return (
			/* oxlint-disable-next-line jsx-a11y/no-autofocus -- Focus inside an opened modal, where a destructive confirm starts on the safe choice. */
			<AlertDialog.Cancel commandfor={context?.id ?? ""} autofocus {...handle.props} />
		);
	};
};

/**
 * The confirming control in the root's colour: inside a {@link Confirm.Form} it submits the
 * form, otherwise it closes the panel for the page to react to.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the control.
 */
Confirm.Action = function ConfirmAction(
	handle: Handle<Omit<AlertDialog.ActionProps, "commandfor">>,
) {
	return () => {
		let context = handle.context.get(Confirm) as Confirm.Context | undefined;
		let form = handle.context.get(Confirm.Form) as Confirm.FormContext | undefined;
		return (
			<AlertDialog.Action
				data-confirm-action=""
				type={form ? "submit" : undefined}
				commandfor={form ? undefined : context?.id}
				color={context?.color ?? DEFAULT_COLOR}
				{...handle.props}
			/>
		);
	};
};

/**
 * Props {@link ConfirmPhrase} serializes into the page for hydration, which is why they are
 * a `type`: `SerializableProps` rejects an interface.
 */
export type ConfirmPhraseProps = {
	/** The input's `id`, which its label points at. */
	id: string;
	/** The exact text that unlocks the confirming control. */
	value: string;
	name?: string;
};

/**
 * Turns a phrase into a `pattern` that matches only that phrase.
 *
 * @param value The phrase to match literally.
 * @returns The phrase with every pattern syntax character escaped.
 */
function escapePattern(value: string): string {
	return value.replace(PATTERN_SYNTAX, "\\$&");
}

/**
 * Client island: the input a type-to-confirm prompt holds. It disables the dialog's
 * confirming control until the typed text matches and clears itself when the dialog
 * closes, so every opening starts locked; without script, `pattern` blocks the submit.
 *
 * @example
 * <ConfirmPhrase id="delete-team-phrase" value="acme" />
 */
export const ConfirmPhrase: EntryComponent<ConfirmPhraseProps> = clientEntry(
	"@sdxc/ui/confirm#ConfirmPhrase",
	function ConfirmPhrase(handle) {
		return () => {
			let { id, name, value } = handle.props;

			return (
				/* oxlint-disable-next-line jsx-a11y/no-autofocus -- Focus inside an opened modal, landing on the one field the decision needs. */
				<Input
					id={id}
					name={name}
					required
					autofocus
					autocomplete="off"
					spellcheck={false}
					pattern={escapePattern(value)}
					mix={[confirmPhrase(value)]}
				/>
			);
		};
	},
);
