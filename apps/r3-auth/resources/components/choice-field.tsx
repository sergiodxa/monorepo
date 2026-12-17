/**
 * A field answered from a long list, such as a language or a time zone. It is a native list, so
 * it works before any script loads, and a script turns it into a field that searches it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { when } from "@sdxc/u/state";
import { Description, Label, Select } from "@sdxc/ui";
import { FieldError } from "@sdxc/ui/field-error";
import { attrs, css } from "remix/component";

import type { Choice, ChoiceGroup } from "~/app/services/regional-preferences";

import { ChoiceSearch } from "~/resources/components/choice-search";
import { splitField } from "~/resources/components/split-field";

export namespace ChoiceField {
	export interface Props {
		name: string;
		label: string;
		description: string;
		/** The chosen value, or blank while there is none. */
		value: string;
		/** What the field says while there is no choice; nobody can go back to it. */
		placeholder: string;
		/** What a search that finds nothing says. */
		empty: string;
		/** The list, as entries on their own or under headings. */
		options: readonly (Choice | ChoiceGroup)[];
		/** Why the last choice was refused, or `null` when it is fine. */
		error: string | null;
	}
}

/**
 * One entry. Its flag comes last in the text, so typing a name finds the entry, and first on
 * screen wherever the browser lets a page lay an entry out.
 */
function ChoiceOption(handle: Handle<{ choice: Choice; chosen: string }>) {
	return () => {
		let { choice, chosen } = handle.props;
		return (
			<Select.Option
				value={choice.value}
				data-name={choice.name}
				data-detail={choice.detail ?? undefined}
				data-flag={choice.flag || undefined}
				selected={choice.value === chosen}
				mix={[hstack({ gap: 2, align: "center" }), when("&::checkmark", raw({ order: -2 }))]}
			>
				<span lang={choice.lang} dir="auto">
					{choice.name}
				</span>
				{choice.detail && (
					<span mix={[fg("inherit"), raw({ opacity: 0.75 })]}>{` ${choice.detail}`}</span>
				)}
				{choice.flag && (
					<span aria-hidden="true" mix={[raw({ order: -1 })]}>
						{` ${choice.flag}`}
					</span>
				)}
			</Select.Option>
		);
	};
}

/** Renders the caption, the list and what is wrong with the last choice. */
export function ChoiceField(handle: Handle<ChoiceField.Props>) {
	return () => {
		let { name, label, description, value, placeholder, empty, options, error } = handle.props;
		let id = `${name}-choice`;
		let describedBy = error ? `${id}-help ${id}-error` : `${id}-help`;

		return (
			<div mix={[vstack({ gap: "0.5rem" }), splitField()]}>
				<Label id={`${id}-label`} htmlFor={id}>
					{label}
				</Label>
				<Description id={`${id}-help`} data-caption="">
					{description}
				</Description>
				<div>
					<Select
						id={id}
						name={name}
						aria-describedby={describedBy}
						mix={
							[
								error !== null && attrs({ "aria-invalid": "true" }),
								css({
									"&::picker(select)": {
										appearance: "base-select",
										maxBlockSize: "20rem",
										marginBlock: "0.25rem",
									},
								}),
							] as Select.Props["mix"]
						}
					>
						<Select.Trigger>
							<Select.Value mix={[hstack({ gap: 2, align: "center" })]} />
						</Select.Trigger>
						{value === "" && (
							<Select.Option value="" selected disabled hidden>
								{placeholder}
							</Select.Option>
						)}
						{options.map((option) =>
							"choices" in option ? (
								<Select.Group key={option.label} label={option.label}>
									{option.choices.map((choice) => (
										<ChoiceOption key={choice.value} choice={choice} chosen={value} />
									))}
								</Select.Group>
							) : (
								<ChoiceOption key={option.value} choice={option} chosen={value} />
							),
						)}
					</Select>
					<ChoiceSearch
						listId={id}
						labelId={`${id}-label`}
						describedBy={describedBy}
						invalid={error !== null}
						placeholder={placeholder}
						empty={empty}
					/>
				</div>
				{error && <FieldError id={`${id}-error`}>{error}</FieldError>}
			</div>
		);
	};
}
