/**
 * The quiet "Was this helpful?" closing a docs page, as a plain form that posts without
 * JavaScript: picking Yes or No reveals an optional note and the send button through CSS
 * alone, and the server answers by rendering the same component in its `sent` state.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { ThumbsDownIcon, ThumbsUpIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { opacity, rounded, transition } from "@sdxc/u/effects";
import { cursor, mergeMix, raw } from "@sdxc/u/general";
import { flex, gap, hstack, inlineFlex, items, vstack } from "@sdxc/u/layout";
import { motionSafe, startingStyle } from "@sdxc/u/responsive";
import { is, m, maxIs, minIs, pb, pi } from "@sdxc/u/size";
import { has, hover } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { TextArea } from "../components/textarea.js";

/** Field carrying the vote, posted as `"yes"` or `"no"`. */
export const DOCS_FEEDBACK_VOTE_FIELD = "helpful";

/** Field carrying the optional note. */
export const DOCS_FEEDBACK_NOTE_FIELD = "note";

/** Field carrying the page the vote is about. */
export const DOCS_FEEDBACK_PAGE_FIELD = "page";

/** Selector matching a picked vote; a form holding one shows its note. */
const VOTED = `input[name="${DOCS_FEEDBACK_VOTE_FIELD}"]:checked`;

/**
 * Prop types for {@link DocsFeedback} and its parts.
 */
export namespace DocsFeedback {
	/** `idle` asks the question; `sent` thanks the reader in place of the form. */
	export type State = "idle" | "sent";

	/** What the block shares with its parts. */
	export interface Context {
		sent: boolean;
		/** The id the question takes, which names the vote's radio group. */
		questionId: string;
	}

	/** Native `<div>` attributes plus the state, with `.Thanks` and `.Form` as children. */
	export interface Props extends TagProps<"div"> {
		/** @default "idle" */
		state?: State;
	}

	/** Native `<p>` attributes, with the thank-you shown in the `sent` state as children. */
	export interface ThanksProps extends TagProps<"p"> {}

	/** Native `<form>` attributes plus the page the vote is about and how it renders back. */
	export interface FormProps extends TagProps<"form"> {
		/** Identifier of the page, posted in the `page` field; usually its path. */
		page: string;
		/**
		 * The named frame the vote reloads (`data-rmx-target`), so a page that renders this
		 * block inside `<Frame name>` swaps in the thank-you without reloading the page.
		 */
		frame?: string;
		/**
		 * `"manual"` keeps the reader where they are when the vote's response renders, instead
		 * of the scroll reset a navigation does by default (`data-rmx-reset-scroll`).
		 */
		resetScroll?: "manual" | "after-transition";
	}

	/** Native `<div>` attributes, with a `.Question` and `.Choices` as children. */
	export interface VoteProps extends TagProps<"div"> {}

	/** Native `<span>` attributes, with the question, such as "Was this page helpful?". */
	export interface QuestionProps extends TagProps<"span"> {}

	/** Native `<span>` attributes, with two `.Choice`s as children. */
	export interface ChoicesProps extends TagProps<"span"> {}

	/** Native `<label>` attributes plus the vote it posts, with its word as children. */
	export interface ChoiceProps extends TagProps<"label"> {
		value: "yes" | "no";
	}

	/** Native `<div>` attributes, with a `.NoteField` and a `.Send` as children. */
	export interface NoteProps extends TagProps<"div"> {}

	/** Native `<label>` attributes, with the note's label, such as "Anything we could add?". */
	export interface NoteFieldProps extends TagProps<"label"> {}

	/** Native `<button>` attributes, with the button's word ("Send") as children. */
	export interface SendProps extends Button.Props {}
}

/**
 * Renders the block and shares its state with the parts: the form while idle, the thank-you
 * once `state` is `sent`. The form posts `helpful=yes|no`, `page` and an optional `note`.
 *
 * @param handle Runtime handle carrying the block's props and providing the context.
 * @returns The render function producing the block's markup.
 * @example
 * <DocsFeedback state={sent ? "sent" : "idle"}>
 * 	<DocsFeedback.Thanks>Thanks for the feedback</DocsFeedback.Thanks>
 * 	<DocsFeedback.Form action="/docs/feedback" page="/docs/alerts">
 * 		<DocsFeedback.Vote>
 * 			<DocsFeedback.Question>Was this page helpful?</DocsFeedback.Question>
 * 			<DocsFeedback.Choices>
 * 				<DocsFeedback.Choice value="yes">Yes</DocsFeedback.Choice>
 * 				<DocsFeedback.Choice value="no">No</DocsFeedback.Choice>
 * 			</DocsFeedback.Choices>
 * 		</DocsFeedback.Vote>
 * 		<DocsFeedback.Note>
 * 			<DocsFeedback.NoteField>Anything we could add? (optional)</DocsFeedback.NoteField>
 * 			<DocsFeedback.Send>Send</DocsFeedback.Send>
 * 		</DocsFeedback.Note>
 * 	</DocsFeedback.Form>
 * </DocsFeedback>
 */
export function DocsFeedback(handle: Handle<DocsFeedback.Props, DocsFeedback.Context>) {
	let questionId = `${handle.id}-question`;
	return () => {
		let { state, mix, ...rest } = handle.props;
		let sent = state === "sent";
		handle.context.set({ sent, questionId });

		return (
			<div
				{...rest}
				data-slot="docs-feedback"
				data-state={sent ? "sent" : "idle"}
				mix={mergeMix([minIs(0), text("sm"), fg("neutral")], mix)}
			/>
		);
	};
}

/**
 * Reads the block's context, falling back to the idle state so a part drawn alone renders.
 *
 * @param handle The part's handle.
 * @returns The state and the question's id.
 */
function readContext<P>(handle: Handle<P>): DocsFeedback.Context {
	return (
		(handle.context.get(DocsFeedback) as DocsFeedback.Context | undefined) ?? {
			sent: false,
			questionId: `${handle.id}-question`,
		}
	);
}

/**
 * The thank-you, a live status that is empty and hidden while idle and shows its children
 * once sent, so a reader on a screen reader hears it after an enhanced submit.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the status.
 */
DocsFeedback.Thanks = function DocsFeedbackThanks(handle: Handle<DocsFeedback.ThanksProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let { sent } = readContext(handle);
		return (
			<p
				role="status"
				{...rest}
				data-slot="docs-feedback-thanks"
				mix={mergeMix([m(0), sent ? [] : visuallyHidden()], mix)}
			>
				{sent ? children : ""}
			</p>
		);
	};
};

/**
 * The vote form, posting the page with the vote; it draws nothing once the block is sent.
 *
 * @param handle Runtime handle carrying the form's props.
 * @returns The render function producing the form.
 */
DocsFeedback.Form = function DocsFeedbackForm(handle: Handle<DocsFeedback.FormProps>) {
	return () => {
		let { children, page, frame, resetScroll, mix, ...rest } = handle.props;
		let { sent } = readContext(handle);
		if (sent) return null;
		return (
			<form
				method="post"
				data-rmx-target={frame}
				data-rmx-reset-scroll={resetScroll}
				{...rest}
				data-slot="docs-feedback-form"
				mix={mergeMix([vstack({ gap: 3, align: "stretch" })], mix)}
			>
				<input type="hidden" name={DOCS_FEEDBACK_PAGE_FIELD} value={page} />
				{children}
			</form>
		);
	};
};

/**
 * The question and its choices as one radio group named by the question, wrapping on a
 * narrow column.
 *
 * @param handle Runtime handle carrying the group's props.
 * @returns The render function producing the group.
 */
DocsFeedback.Vote = function DocsFeedbackVote(handle: Handle<DocsFeedback.VoteProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { questionId } = readContext(handle);
		return (
			<div
				role="radiogroup"
				aria-labelledby={questionId}
				{...rest}
				data-slot="docs-feedback-vote"
				mix={mergeMix(
					[flex(), items("center"), gap(4, 3), raw({ flexWrap: "wrap" }), minIs(0)],
					mix,
				)}
			/>
		);
	};
};

/**
 * The question the vote answers, which names the radio group.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the question.
 */
DocsFeedback.Question = function DocsFeedbackQuestion(handle: Handle<DocsFeedback.QuestionProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { questionId } = readContext(handle);
		return (
			<span
				id={questionId}
				{...rest}
				data-slot="docs-feedback-question"
				mix={mergeMix([weight("medium"), fg("neutral.emphasis")], mix)}
			/>
		);
	};
};

/**
 * The two choices side by side.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the row.
 */
DocsFeedback.Choices = function DocsFeedbackChoices(handle: Handle<DocsFeedback.ChoicesProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="docs-feedback-choices"
				mix={mergeMix([hstack({ gap: 2, align: "center" })], mix)}
			/>
		);
	};
};

/**
 * One vote as a radio inside a pill-shaped label with its thumb, so the choice is a native,
 * keyboardable radio group; the picked pill fills, and keyboard focus rings the pill.
 *
 * @param handle Runtime handle carrying the label's props.
 * @returns The render function producing the choice.
 */
DocsFeedback.Choice = function DocsFeedbackChoice(handle: Handle<DocsFeedback.ChoiceProps>) {
	return () => {
		let { children, value, mix, ...rest } = handle.props;
		let Icon = value === "yes" ? ThumbsUpIcon : ThumbsDownIcon;

		return (
			<label
				{...rest}
				data-slot="docs-feedback-choice"
				mix={mergeMix(
					[
						inlineFlex(),
						items("center"),
						gap(1.5),
						pi(3),
						pb(1),
						rounded("full"),
						border({ color: "neutral.border", width: 1, style: "solid" }),
						cursor("pointer"),
						transition("background-color, border-color, color", { duration: 150 }),
						hover(bg("neutral.bg-tint")),
						has(":checked", [bg("brand.tint"), border("brand.border"), fg("brand")]),
						has(":focus-visible", outline({ color: "brand.ring", offset: 2 })),
					],
					mix,
				)}
			>
				<input
					type="radio"
					name={DOCS_FEEDBACK_VOTE_FIELD}
					value={value}
					required
					mix={[visuallyHidden()]}
				/>
				<Icon size={16} aria-hidden="true" mix={[is("1rem")]} />
				{children}
			</label>
		);
	};
};

/**
 * The optional note and the send button, revealed once a vote is picked.
 *
 * @param handle Runtime handle carrying the block's props.
 * @returns The render function producing the block.
 */
DocsFeedback.Note = function DocsFeedbackNote(handle: Handle<DocsFeedback.NoteProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="docs-feedback-note"
				mix={mergeMix(
					[
						/**
						 * One rule holds both displays, so the revealed state always outranks the
						 * hidden one whatever order the stylesheet layers land in.
						 */
						raw({ display: "none", [`&:where(form:has(${VOTED}) *)`]: { display: "grid" } }),
						gap(2),
						maxIs("32rem"),
						motionSafe([transition("opacity", { duration: 150 }), startingStyle(opacity(0))]),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The note's label over its three-row text area, posted in the `note` field.
 *
 * @param handle Runtime handle carrying the label's props.
 * @returns The render function producing the field.
 */
DocsFeedback.NoteField = function DocsFeedbackNoteField(
	handle: Handle<DocsFeedback.NoteFieldProps>,
) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<label
				{...rest}
				data-slot="docs-feedback-note-field"
				mix={mergeMix([vstack({ gap: 1.5, align: "stretch" })], mix)}
			>
				<span>{children}</span>
				<TextArea name={DOCS_FEEDBACK_NOTE_FIELD} rows={3} />
			</label>
		);
	};
};

/**
 * The button that sends the vote and the note.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 */
DocsFeedback.Send = function DocsFeedbackSend(handle: Handle<DocsFeedback.SendProps>) {
	return () => (
		<span data-slot="docs-feedback-send">
			<Button type="submit" size="sm" variant="outline" color="neutral" {...handle.props} />
		</span>
	);
};
