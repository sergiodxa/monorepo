/**
 * Opens and closes a ComboBox's list from its disclosure button, whichever list the field has:
 * the popup of a `@remix-run/ui/combobox` context, or the browser's own suggestions for a
 * field with a `<datalist>`. Focus goes to the field, so typing and arrow keys follow a press.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MixinFactory } from "@remix-run/component";

import { attrs, createMixin, on } from "@remix-run/component";
import * as combobox from "@remix-run/ui/combobox";

/** The row that holds a ComboBox's field beside its button. */
const GROUP_SELECTOR = '[data-slot="combobox-group"]';

/**
 * Opens the browser's suggestions for `input`. A browser refuses the call outside a user's
 * press or on a field it cannot open a picker for, and the field then stays focused to type in.
 *
 * @param input Field whose `<datalist>` is shown.
 */
function showSuggestions(input: HTMLInputElement): void {
	input.focus();
	try {
		input.showPicker();
	} catch (error) {
		if (!(error instanceof DOMException)) throw error;
	}
}

/**
 * Makes a ComboBox's button open its list and close it again, keeping what was typed. Inside a
 * `combobox.Context` it also renders `aria-expanded` and `aria-controls`, and turns the button
 * off with the context's `disabled`.
 *
 * @example <ComboBox.Button aria-label={t("form.fruit.toggle")} mix={comboboxToggle()} />
 */
export const comboboxToggle: MixinFactory<HTMLButtonElement> = createMixin<HTMLButtonElement>(
	(handle) => {
		let context = handle.context.get(combobox.Context);

		return () => [
			context
				? attrs({
						"aria-expanded": context.isOpen ? "true" : "false",
						"aria-controls": context.listId,
						...(context.disabled ? { disabled: true } : {}),
					})
				: null,
			/** A press that moved focus off the field would discard the draft on blur. */
			on<HTMLButtonElement, "mousedown">("mousedown", (event) => event.preventDefault()),
			on<HTMLButtonElement, "click">("click", (event) => {
				if (!context) {
					let group = event.currentTarget.closest(GROUP_SELECTOR);
					let input = group?.querySelector("input");
					if (input) showSuggestions(input);
					return;
				}

				if (context.isOpen) return context.close();
				context.inputNode?.focus();
				void context.openFromInputActivation();
			}),
		];
	},
);
