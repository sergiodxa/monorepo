/**
 * The sticky "Unsaved changes · Discard · Save" bar a long form shows once it differs from
 * how it loaded, its buttons as parts and its behaviour in a small island. Discard resets the form, ⌘S or Ctrl+S submits it, and
 * leaving the page asks first while changes are unsaved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { bg, border, fg } from "@sdxc/u/color";
import { opacity, rounded, shadow, transition } from "@sdxc/u/effects";
import { mergeMix, raw } from "@sdxc/u/general";
import { hidden, hstack, sticky } from "@sdxc/u/layout";
import { motionSafe, startingStyle } from "@sdxc/u/responsive";
import { minIs, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { translateProperty } from "@sdxc/u/transform";
import { text, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { Keyboard } from "../components/keyboard.js";

import { saveBarSync } from "./mixins/save-bar-sync.js";
import { saveShortcut } from "./mixins/save-shortcut.js";

/** Prop types for {@link SaveBar} and its parts. */
export namespace SaveBar {
	/** Every native `<div>` attribute, plus the form the bar watches and what it announces. */
	export interface Props extends TagProps<"div"> {
		/** The `id` of the form the bar watches; omit when the bar sits inside that form. */
		form?: string;
		labels: {
			/** What the bar's live region announces once the form changes, such as "Unsaved changes". */
			message: string;
			/**
			 * The question asked before a link the page follows in place would lose the changes,
			 * such as "Leave without saving your changes?". @default message
			 */
			leave?: string;
		};
	}

	/** What the bar hands its buttons. */
	export interface Context {
		form?: string;
	}

	/** Every {@link Button} prop. */
	export type ButtonProps = Button.Props;

	/** Every native `<kbd>` attribute. */
	export interface ShortcutProps extends TagProps<"kbd"> {}
}

/**
 * Props {@link SaveBarBehavior} serializes into the page for hydration, which is why they are a
 * `type`: `SerializableProps` rejects an interface.
 */
export type SaveBarBehaviorProps = {
	form?: string;
	message: string;
	leave?: string;
};

/**
 * Renders the bar, hidden until the watched form changes: a live region announcing the
 * change, then the children, such as {@link SaveBar.Discard} and {@link SaveBar.Save}. Place it
 * as the form's last child so it sticks to the bottom of the viewport while the form scrolls;
 * the form keeps its own Save, which is what a browser without script uses.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the bar.
 * @example
 * <SaveBar labels={{ message: "Unsaved changes" }}>
 * 	<SaveBar.Discard>Discard</SaveBar.Discard>
 * 	<SaveBar.Save>Save <SaveBar.Shortcut>⌘S</SaveBar.Shortcut></SaveBar.Save>
 * </SaveBar>
 */
export function SaveBar(handle: Handle<SaveBar.Props, SaveBar.Context>) {
	return () => {
		let { form, labels, children, mix, ...rest } = handle.props;
		handle.context.set({ form });

		return (
			<div
				{...rest}
				data-slot="save-bar"
				hidden
				mix={mergeMix(
					[
						sticky(),
						hstack({ gap: 3, align: "center" }),
						raw({ insetBlockEnd: "1rem", flexWrap: "wrap", zIndex: 10 }),
						p(2, 2, 2, 4),
						rounded("lg"),
						border({ color: "neutral", width: 1 }),
						bg(),
						shadow("lg"),
						text("sm"),
						when("&[hidden]", hidden()),
						motionSafe([
							transition("opacity, translate"),
							startingStyle([opacity(0), translateProperty("0 0.5rem")]),
						]),
					],
					mix,
				)}
			>
				<p
					role="status"
					mix={[
						raw({ margin: 0, flex: "1 1 auto" }),
						minIs(0),
						weight("medium"),
						fg("neutral.emphasis"),
					]}
				></p>
				{children}
				<SaveBarBehavior form={form} message={labels.message} leave={labels.leave} />
			</div>
		);
	};
}

/**
 * The quiet button that resets the watched form to how it loaded.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 * @example <SaveBar.Discard>Discard</SaveBar.Discard>
 */
SaveBar.Discard = function SaveBarDiscard(handle: Handle<SaveBar.ButtonProps>) {
	return () => {
		let bar = handle.context.get(SaveBar) as SaveBar.Context | undefined;
		return (
			<Button
				type="reset"
				form={bar?.form}
				variant="ghost"
				color="neutral"
				size="sm"
				{...handle.props}
			/>
		);
	};
};

/**
 * The button that submits the watched form.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 * @example <SaveBar.Save>Save <SaveBar.Shortcut>⌘S</SaveBar.Shortcut></SaveBar.Save>
 */
SaveBar.Save = function SaveBarSave(handle: Handle<SaveBar.ButtonProps>) {
	return () => {
		let bar = handle.context.get(SaveBar) as SaveBar.Context | undefined;
		return <Button type="submit" form={bar?.form} size="sm" {...handle.props} />;
	};
};

/**
 * The save shortcut as the platform writes it, such as "⌘S", shown on the Save button.
 *
 * @param handle Runtime handle carrying the host `<kbd>`'s props.
 * @returns The render function producing the cap.
 */
SaveBar.Shortcut = function SaveBarShortcut(handle: Handle<SaveBar.ShortcutProps>) {
	return () => <Keyboard {...handle.props} />;
};

/**
 * Client island inside every {@link SaveBar}: a hidden marker whose `saveBarSync()` unhides the
 * bar while its form differs from how it loaded, binds ⌘S/Ctrl+S, and guards leaving the page.
 * Loads from `@sdxc/ui/app/save-bar#SaveBarBehavior`.
 */
export const SaveBarBehavior: EntryComponent<SaveBarBehaviorProps> = clientEntry(
	"@sdxc/ui/app/save-bar#SaveBarBehavior",
	function SaveBarBehavior(handle) {
		return () => (
			<span
				hidden
				data-slot="save-bar-sync"
				mix={[
					saveBarSync({
						form: handle.props.form,
						message: handle.props.message,
						leave: handle.props.leave,
					}),
				]}
			/>
		);
	},
);

/**
 * Props {@link SaveShortcut} serializes into the page for hydration, which is why they are a
 * `type`: `SerializableProps` rejects an interface.
 */
export type SaveShortcutProps = {
	/** The `id` of the form ⌘S submits; omit when the island sits inside that form. */
	form?: string;
};

/**
 * Client island binding ⌘S/Ctrl+S to a form's primary save: the form holding focus submits, or
 * the only bound form when focus is in none, and a `SaveBar` on the same form steps aside so
 * one keystroke submits once. An explicit `SettingsSection` and `EditorLayout` render it.
 *
 * @example
 * <form method="post"><Input name="name" /><Button type="submit">Save</Button><SaveShortcut /></form>
 */
export const SaveShortcut: EntryComponent<SaveShortcutProps> = clientEntry(
	"@sdxc/ui/app/save-bar#SaveShortcut",
	function SaveShortcut(handle) {
		return () => (
			<span hidden data-slot="save-shortcut" mix={[saveShortcut({ form: handle.props.form })]} />
		);
	},
);
