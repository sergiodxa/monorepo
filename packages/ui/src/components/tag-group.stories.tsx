/**
 * The filters applied to a list, each with the button that drops it, and tags that only label, in both
 * sizes and every color.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";

import { Button } from "./button.js";
import { Label } from "./label.js";
import { TagGroup } from "./tag-group.js";
import { Text } from "./text.js";

/** The filters the row starts with, and the color each reads in. */
const FILTERS = [
	{ value: "remote", label: "Remote", color: "brand" },
	{ value: "typescript", label: "TypeScript", color: "brand" },
	{ value: "senior", label: "Senior", color: "neutral" },
	{ value: "hiring", label: "Hiring now", color: "success" },
	{ value: "eu", label: "EU timezones", color: "warning" },
] as const;

/** Every color a tag comes in. */
const COLORS = ["neutral", "brand", "success", "warning", "danger"] as const;

/** Applied filters that come off one by one, the way the form's answer would draw them. */
export const AppliedFilters = clientEntry(import.meta.url, function AppliedFilters(handle: Handle) {
	let applied: string[] = FILTERS.map((filter) => filter.value);

	/** Drops the filter whose button sent the form. */
	function removeSubmitted(event: SubmitEvent) {
		event.preventDefault();
		let submitter = event.submitter;
		if (!(submitter instanceof HTMLButtonElement)) return;
		applied = applied.filter((value) => value !== submitter.value);
		void handle.update();
	}

	/** Puts every filter back. */
	function restore() {
		applied = FILTERS.map((filter) => filter.value);
		void handle.update();
	}

	return () => (
		<form
			method="post"
			action="/jobs/filters"
			mix={[
				vstack({ gap: 3, align: "start" }),
				is("full"),
				maxIs("24rem"),
				on<HTMLFormElement, "submit">("submit", removeSubmitted),
			]}
		>
			<TagGroup aria-labelledby="filters-label">
				<Label id="filters-label">Applied filters</Label>
				<TagGroup.List>
					{FILTERS.filter((filter) => applied.includes(filter.value)).map((filter) => (
						<TagGroup.Tag key={filter.value} color={filter.color}>
							{filter.label}
							<TagGroup.Remove
								name="remove"
								value={filter.value}
								aria-label={`Remove the ${filter.label} filter`}
							/>
						</TagGroup.Tag>
					))}
				</TagGroup.List>
			</TagGroup>
			{applied.length === 0 ? (
				<Button
					type="button"
					variant="outline"
					size="sm"
					mix={on<HTMLButtonElement, "click">("click", restore)}
				>
					Restore every filter
				</Button>
			) : (
				<Text>
					{applied.length} of {FILTERS.length} filters applied
				</Text>
			)}
		</form>
	);
});

export default {
	removable: () => <AppliedFilters />,
	sizesAndColors: () => (
		<div mix={vstack({ gap: 4, align: "start" })}>
			<TagGroup aria-label="Small tags">
				<TagGroup.List>
					{COLORS.map((color) => (
						<TagGroup.Tag key={color} color={color} size="sm">
							{color}
						</TagGroup.Tag>
					))}
				</TagGroup.List>
			</TagGroup>
			<TagGroup aria-label="Medium tags">
				<TagGroup.List>
					{COLORS.map((color) => (
						<TagGroup.Tag key={color} color={color} size="md">
							{color}
						</TagGroup.Tag>
					))}
				</TagGroup.List>
			</TagGroup>
		</div>
	),
} satisfies Stories;
