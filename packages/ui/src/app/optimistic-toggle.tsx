/**
 * An on/off control (read, saved, starred) that is a real POST form, its two states' content as
 * parts. With script it flips the moment it is pressed and posts in the background; a refused
 * post puts it back and says why, in copy picked by the response status.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { gap, hidden, inlineFlex, items, shrink } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { text } from "@sdxc/u/typography";

import type { Button as ButtonTypes } from "../components/button.js";

import { Button } from "../components/button.js";

import { optimisticToggleSync, toneOf } from "./mixins/optimistic-toggle-sync.js";

/** Prop types for {@link OptimisticToggle} and its parts. */
export namespace OptimisticToggle {
	/** The form's target, state and the strings its control announces. */
	export interface Props {
		/** Where the form posts. */
		action: string;
		/** Field the next state submits under; its value is `"true"` to turn on, `"false"` to turn off. */
		name: string;
		/** Whether the toggle is on now, as the server knows it. */
		pressed: boolean;
		/** Hidden fields submitted with it: a CSRF token, the page to return to. */
		fields?: Record<string, string>;
		labels: Labels;
		/**
		 * The button's look in both states, its tone still neutral while off and brand while on:
		 * `solid` for a Follow that should read as the row's one action. @default "ghost"
		 */
		variant?: ButtonTypes.Variant;
		/** @default "sm" */
		size?: ButtonTypes.Size;
		/** An {@link OptimisticToggle.On} and an {@link OptimisticToggle.Off}. */
		children?: RemixNode;
	}

	/** The control's accessible names and the copy its live region announces. */
	export type Labels = {
		/** The control's name, such as "Star"; `aria-pressed` carries the state. */
		label: string;
		/** Its name while on, such as "Mark as unread", when that reads better than `label`. */
		pressed?: string;
		/** Announced beside the control when the server refused the change. */
		failed: string;
		/** Announced instead of `failed` for a refusal with one of these HTTP statuses, such as 507. */
		refused?: Record<number, string>;
	};

	/** Every native `<span>` attribute. */
	export interface ContentProps extends TagProps<"span"> {}
}

/**
 * Props {@link OptimisticToggleBehavior} serializes into the page for hydration, which is why they
 * are a `type`: `SerializableProps` rejects an interface.
 */
export type OptimisticToggleBehaviorProps = {
	failed: string;
	refused?: Record<number, string>;
	label: string;
	pressedLabel: string;
	pressed: boolean;
};

/**
 * Renders the form and its toggle button, holding both states' content as
 * {@link OptimisticToggle.On} and {@link OptimisticToggle.Off} parts so a flip is a change of
 * `data-pressed` on the form; the button is named by `labels` in either state.
 *
 * @param handle Runtime handle carrying the toggle's props.
 * @returns The render function producing the form.
 * @example
 * <OptimisticToggle action={`/posts/${post.id}/star`} name="starred" pressed={post.starred}
 * 	fields={{ returnTo: url.pathname }} labels={{ label: "Star", failed: "Failed" }}>
 * 	<OptimisticToggle.On><StarIcon fill="currentColor" /></OptimisticToggle.On>
 * 	<OptimisticToggle.Off><StarIcon /></OptimisticToggle.Off>
 * </OptimisticToggle>
 */
export function OptimisticToggle(handle: Handle<OptimisticToggle.Props>) {
	return () => {
		let {
			action,
			name,
			pressed,
			fields,
			labels,
			children,
			variant = "ghost",
			size = "sm",
		} = handle.props;
		let pressedLabel = labels.pressed ?? labels.label;
		let currentLabel = pressed ? pressedLabel : labels.label;

		return (
			<form
				method="post"
				action={action}
				data-slot="optimistic-toggle"
				data-pressed={pressed ? "" : undefined}
				mix={[
					inlineFlex(),
					items("center"),
					gap(1.5),
					/** A flex row around the content, so a glyph centres on the button and not on a text line. */
					when("& :where([data-toggle-content])", [
						inlineFlex(),
						items("center"),
						raw({ gap: "inherit" }),
					]),
					when('&[data-pressed] [data-toggle-content="off"]', hidden()),
					when('&:not([data-pressed]) [data-toggle-content="on"]', hidden()),
					/**
					 * The live region stays in the document so a refusal is announced, and out of the
					 * row while it says nothing, so the control centres on its button alone.
					 */
					when("& > [role=status]:empty", raw({ position: "absolute" })),
					/** An icon counts at its own size, so a crowded row never squeezes the button under it. */
					when("& [data-toggle-content] > svg", [shrink(), maxIs("none")]),
				]}
			>
				{Object.entries(fields ?? {}).map(([field, value]) => (
					<input type="hidden" name={field} value={value} />
				))}
				<input type="hidden" name={name} value={pressed ? "false" : "true"} data-toggle-next="" />
				<Button
					type="submit"
					size={size}
					variant={variant}
					color={toneOf(pressed, false)}
					aria-pressed={pressed ? "true" : "false"}
					aria-label={currentLabel}
					title={currentLabel}
				>
					{children}
				</Button>
				<span role="status" mix={[text("xs"), fg("danger")]} />
				<OptimisticToggleBehavior
					failed={labels.failed}
					refused={labels.refused}
					label={labels.label}
					pressedLabel={pressedLabel}
					pressed={pressed}
				/>
			</form>
		);
	};
}

/**
 * What the button shows while the toggle is on, such as a filled star or "Following".
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the content.
 */
OptimisticToggle.On = function OptimisticToggleOn(handle: Handle<OptimisticToggle.ContentProps>) {
	return () => <span {...handle.props} data-toggle-content="on" />;
};

/**
 * What the button shows while the toggle is off, such as an outlined star or "Follow".
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the content.
 */
OptimisticToggle.Off = function OptimisticToggleOff(handle: Handle<OptimisticToggle.ContentProps>) {
	return () => <span {...handle.props} data-toggle-content="off" />;
};

/**
 * Client island inside every {@link OptimisticToggle}: a hidden marker whose
 * `optimisticToggleSync()` flips the form the moment it is pressed, posts in the background and
 * puts it back on a refusal. Loads from `@sdxc/ui/app/optimistic-toggle#OptimisticToggleBehavior`.
 */
export const OptimisticToggleBehavior: EntryComponent<OptimisticToggleBehaviorProps> = clientEntry(
	"@sdxc/ui/app/optimistic-toggle#OptimisticToggleBehavior",
	function OptimisticToggleBehavior(handle) {
		return () => (
			<span hidden data-slot="optimistic-toggle-sync" mix={[optimisticToggleSync(handle.props)]} />
		);
	},
);
