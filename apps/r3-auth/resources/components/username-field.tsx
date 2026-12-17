/**
 * Client island: a username field that says, once the person stops typing, whether the name can
 * be used and is free. A check that gets no answer stays quiet, and the form still submits, since
 * the server decides again when the name is saved.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { isFailure, wrap } from "@sdxc/result";
import { visuallyHidden } from "@sdxc/u/a11y";
import { fg } from "@sdxc/u/color";
import { TextField } from "@sdxc/ui";
import { clientEntry, on } from "remix/component";

import { isUsername, normalizeUsername } from "~/app/services/username";
import { splitField } from "~/resources/components/split-field";

/** How long typing must pause before a name is checked, in milliseconds. */
const CHECK_DELAY_MS = 400;

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client entry's
 * props are checked against.
 */
type UsernameFieldProps = {
	label: string;
	/** A line under the caption saying what a username is. */
	description?: string;
	placeholder: string;
	/** What the field starts with: the stored name, a refused one, or blank. */
	value: string;
	/** The account's own username, which needs no check. */
	current: string;
	/** Where a name is checked; it answers `{ available }` for `?username=`. */
	checkHref: string;
	/** Whether the form needs a name, or a blank field keeps the current one. */
	required: boolean;
	autoComplete: string;
	labels: { available: string; taken: string; invalid: string };
	/** Why the server refused the last name, shown until the person types again. */
	error: string | null;
	/** Whether the field takes focus on load, as the form's first refused one. */
	focusOnLoad: boolean;
};

/** Asks whether a name is free, with `null` when no usable answer arrived. */
async function checkAvailability(
	href: string,
	username: string,
	signal: AbortSignal,
): Promise<boolean | null> {
	let query = new URLSearchParams({ username });
	let answer = await wrap(async () => {
		let response = await fetch(`${href}?${query}`, {
			signal,
			headers: { Accept: "application/json" },
		});
		return response.ok ? ((await response.json()) as { available?: unknown }) : null;
	});
	if (isFailure(answer)) return null;
	let available = answer.data?.available;
	return typeof available === "boolean" ? available : null;
}

/** Renders the username field with the answer to the latest check under it. */
export const UsernameField = clientEntry(
	import.meta.url,
	function UsernameField(handle: Handle<UsernameFieldProps>) {
		let availabilityId = `${handle.id}-available`;
		let available: boolean | null = null;
		let invalid = false;
		let error = handle.props.error;

		/**
		 * Clears the last answer at once, so it never sits beside a different name, then
		 * checks the new one after a pause. Each keystroke aborts the check before it.
		 */
		async function check(event: Event, signal: AbortSignal) {
			if (!(event.target instanceof HTMLInputElement)) return;
			let typed = event.target.value.trim();
			let username = normalizeUsername(typed);
			let unchecked = typed === "" || typed === handle.props.current;
			available = null;
			error = null;
			invalid = false;
			void handle.update();

			if (unchecked) return;
			await new Promise((resolve) => setTimeout(resolve, CHECK_DELAY_MS));
			if (signal.aborted) return;

			if (!isUsername(username)) {
				invalid = true;
				void handle.update();
				return;
			}

			let answer = await checkAvailability(handle.props.checkHref, username, signal);
			if (signal.aborted) return;
			available = answer;
			void handle.update();
		}

		return () => {
			let { label, description, placeholder, value, required, autoComplete, labels, focusOnLoad } =
				handle.props;
			let taken = available === false ? labels.taken : null;
			let problem = invalid ? labels.invalid : taken;
			let refusal: RemixNode = error ?? problem;
			let answer = available ? labels.available : problem;

			return (
				<TextField
					name="username"
					defaultValue={value}
					placeholder={placeholder}
					required={required}
					// oxlint-disable-next-line jsx-a11y/no-autofocus -- Only as the first refused field after a failed submit, so the person lands on the problem.
					autoFocus={focusOnLoad}
					autoComplete={autoComplete}
					autoCapitalize="none"
					spellcheck={false}
					mix={[splitField(), on<HTMLDivElement, "input">("input", check)]}
				>
					<TextField.Label>{label}</TextField.Label>
					{description && (
						<TextField.Description data-caption="">{description}</TextField.Description>
					)}
					{refusal && <TextField.Error>{refusal}</TextField.Error>}
					{available && (
						<TextField.Description
							id={availabilityId}
							data-message=""
							mix={[fg("success.emphasis")]}
						>
							{labels.available}
						</TextField.Description>
					)}
					<span role="status" mix={[visuallyHidden()]}>
						{answer}
					</span>
				</TextField>
			);
		};
	},
);

export default UsernameField;
