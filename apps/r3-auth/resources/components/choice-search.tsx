/**
 * Client island: turns a long native list into a field that searches it. The list stays in the
 * form and keeps the choice, so only an entry of it is ever sent, and it is what people use
 * while no script runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { ChevronDownIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { absolute, relative } from "@sdxc/u/layout";
import { Autocomplete, AUTOCOMPLETE_SELECT_EVENT } from "@sdxc/ui/autocomplete";
import { clientEntry, on } from "remix/component";

/** Declared as a `type` to satisfy the constraint a client entry's props are checked against. */
type ChoiceSearchProps = {
	/** The id of the list this field searches. */
	listId: string;
	/** The id of the caption that names both. */
	labelId: string;
	/** The ids of the help and error text under the field, separated by spaces. */
	describedBy: string;
	invalid: boolean;
	/** What the field says while there is no choice. */
	placeholder: string;
	/** What the field says when nothing in the list matches. */
	empty: string;
};

/** An entry of the list, as the server wrote it on its `<option>`. */
interface Entry {
	value: string;
	name: string;
	detail: string | undefined;
	flag: string | undefined;
}

function readEntries(list: HTMLSelectElement): Entry[] {
	let choices = Array.from(list.options).filter((option) => !option.disabled);
	return choices.map((option) => ({
		value: option.value,
		name: option.dataset.name ?? option.text,
		detail: option.dataset.detail,
		flag: option.dataset.flag,
	}));
}

/** Renders nothing until the list is there to read, then takes its place on screen. */
export const ChoiceSearch = clientEntry(
	import.meta.url,
	function ChoiceSearch(handle: Handle<ChoiceSearchProps>) {
		let inputId = `${handle.props.listId}-search`;
		let list: HTMLSelectElement | null = null;
		let entries: Entry[] = [];

		handle.queueTask(() => {
			let found = document.getElementById(handle.props.listId);
			if (!(found instanceof HTMLSelectElement)) return;
			list = found;
			entries = readEntries(list);
			list.style.display = "none";
			let label = document.getElementById(handle.props.labelId);
			if (label instanceof HTMLLabelElement) label.htmlFor = inputId;
			void handle.update();
		});

		/** The current choice with its flag, which the field shows whenever nobody is searching. */
		function chosenName(): string {
			let chosen = entries.find((entry) => entry.value === list?.value);
			return chosen ? `${chosen.flag ?? ""} ${chosen.name}`.trim() : "";
		}

		/** Empties the field, so opening it shows the whole list with the choice as a hint. */
		function startSearch(event: Event) {
			if (!(event.target instanceof HTMLInputElement)) return;
			event.target.placeholder = chosenName() || handle.props.placeholder;
			event.target.value = "";
			event.target.dispatchEvent(new Event("input", { bubbles: true }));
		}

		/** Puts the choice's name back, whatever was typed. */
		function endSearch(event: Event) {
			if (event.target instanceof HTMLInputElement) event.target.value = chosenName();
		}

		return () => {
			if (!list) return null;
			let { labelId, describedBy, invalid, placeholder, empty } = handle.props;

			return (
				<div
					mix={[
						relative(),
						on<HTMLElement, "focusin">("focusin", startSearch),
						on<HTMLElement, "focusout">("focusout", endSearch),
						on(AUTOCOMPLETE_SELECT_EVENT, (event) => {
							if (!list) return;
							list.value = event.detail.value;
							list.dispatchEvent(new Event("change", { bubbles: true }));
							endSearch(event);
						}),
					]}
				>
					<Autocomplete
						id={inputId}
						aria-labelledby={labelId}
						aria-describedby={describedBy}
						aria-invalid={invalid || undefined}
						placeholder={placeholder}
						defaultValue={chosenName()}
					>
						<Autocomplete.Empty>{empty}</Autocomplete.Empty>
						<Autocomplete.List items={entries}>
							{(entry) => (
								<Autocomplete.Option
									key={entry.value}
									value={entry.value}
									label={entry.name}
									description={entry.detail}
								>
									{entry.flag}
								</Autocomplete.Option>
							)}
						</Autocomplete.List>
					</Autocomplete>
					<ChevronDownIcon
						size={16}
						aria-hidden="true"
						mix={[
							absolute(),
							fg("neutral.muted"),
							raw({ insetBlockStart: "0.75rem", insetInlineEnd: "0.75rem", pointerEvents: "none" }),
						]}
					/>
				</div>
			);
		};
	},
);

export default ChoiceSearch;
