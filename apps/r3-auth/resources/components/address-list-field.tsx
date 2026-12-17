/**
 * Client island: one field holding several addresses, each in an input posted under the same
 * name. An app registers one per place it runs, such as production and localhost, so rows are
 * added and removed here before the form is saved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { PlusIcon, XIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { flex, flexCol, gap, grow, items } from "@sdxc/u/layout";
import { m, minIs } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { Button, FieldError, Input, Text } from "@sdxc/ui";
import { clientEntry, on } from "remix/component";

import { splitField } from "~/resources/components/split-field";

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client
 * entry's props are checked against.
 */
type AddressListFieldProps = {
	/** Name every input posts under. */
	name: string;
	/** Caption of the whole list. */
	label: string;
	/** What one address is called; its position follows it in each input's accessible name. */
	itemLabel: string;
	placeholder: string;
	help: string;
	addLabel: string;
	removeLabel: string;
	/** The addresses the list starts with; an empty list starts with one blank input. */
	values: string[];
	/** Why each address was refused, by position, with `null` for an accepted one. */
	errors: Array<string | null>;
	/** Position of the input that takes focus on load, as the form's first refused field. */
	focusIndex: number | null;
};

/** One address being edited; `key` keeps what was typed with its row as others come and go. */
interface Row {
	key: number;
	value: string;
	error: string | null;
}

/** Renders the rows with a control to remove each while another remains, and one to add. */
export const AddressListField = clientEntry(
	import.meta.url,
	function AddressListField(handle: Handle<AddressListFieldProps>) {
		let { values, errors } = handle.props;
		let rows: Row[] = (values.length > 0 ? values : [""]).map((value, index) => ({
			key: index,
			value,
			error: errors[index] ?? null,
		}));
		let nextKey = rows.length;

		/** Re-renders, then moves focus to the input of the row at `index`. */
		async function showAndFocus(index: number) {
			await handle.update();
			let row = rows[index];
			if (row) document.getElementById(`${handle.id}-${row.key}`)?.focus();
		}

		/** Opens a blank row at the end, ready to type in. */
		function add() {
			rows = [...rows, { key: nextKey++, value: "", error: null }];
			void showAndFocus(rows.length - 1);
		}

		/** Drops a row, leaving focus on the one that took its place or the last one. */
		function remove(index: number) {
			rows = rows.filter((_, position) => position !== index);
			void showAndFocus(Math.min(index, rows.length - 1));
		}

		return () => {
			let { name, label, itemLabel, placeholder, help, addLabel, removeLabel, focusIndex } =
				handle.props;
			let labelId = `${handle.id}-label`;
			let helpId = `${handle.id}-help`;

			return (
				<div
					role="group"
					aria-labelledby={labelId}
					aria-describedby={helpId}
					mix={[flex(), flexCol(), gap(2), splitField()]}
				>
					<span
						id={labelId}
						data-caption=""
						mix={[text("sm"), weight("medium"), fg("neutral.emphasis")]}
					>
						{label}
					</span>
					<Text id={helpId} data-caption="" mix={[m(0), text("sm"), fg("neutral.muted")]}>
						{help}
					</Text>
					<div mix={[flex(), flexCol(), gap(2)]}>
						{rows.map((row, index) => {
							let inputId = `${handle.id}-${row.key}`;
							let errorId = `${inputId}-error`;

							return (
								<div key={row.key} mix={[flex(), flexCol(), gap(1.5)]}>
									<div mix={[flex(), items("center"), gap(1)]}>
										<Input
											id={inputId}
											type="url"
											name={name}
											required={index === 0}
											defaultValue={row.value}
											placeholder={placeholder}
											// oxlint-disable-next-line jsx-a11y/no-autofocus -- Only the first refused field after a failed submit, so the administrator lands on the problem.
											autoFocus={index === focusIndex || undefined}
											aria-label={`${itemLabel} ${index + 1}`}
											aria-invalid={row.error ? "true" : undefined}
											aria-describedby={row.error ? errorId : undefined}
											mix={[grow(), minIs(0)]}
										/>
										{rows.length > 1 && (
											<Button
												type="button"
												variant="ghost"
												color="neutral"
												aria-label={`${removeLabel} ${itemLabel} ${index + 1}`}
												mix={[on("click", () => remove(index))]}
											>
												<XIcon aria-hidden="true" />
											</Button>
										)}
									</div>
									{row.error && <FieldError id={errorId}>{row.error}</FieldError>}
								</div>
							);
						})}
						<div>
							<Button
								type="button"
								variant="surface"
								color="neutral"
								size="sm"
								mix={[on("click", add)]}
							>
								<PlusIcon aria-hidden="true" />
								{addLabel}
							</Button>
						</div>
					</div>
				</div>
			);
		};
	},
);

export default AddressListField;
