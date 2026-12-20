/**
 * A date and time field in the author's own zone: it shows a stored instant in local time and
 * sends, beside the value, the zone's offset from UTC on that date, so the server reads the
 * time the author meant whatever zone the Worker runs in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Input } from "@sdxc/ui";
import { clientEntry, on } from "remix/component";

/** Props of the field. */
export interface LocalTimeFieldProps {
	id: string;
	/** The stored instant as an ISO string, or `null` for an empty field. */
	value: string | null;
	/** The form the field submits with, when it sits outside that form. */
	form?: string;
}

/** The `datetime-local` value of an instant in this browser's zone. */
function localValue(instant: string | null): string {
	if (instant === null) return "";
	let date = new Date(instant);
	let pad = (part: number) => String(part).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Minutes from UTC on the date a `datetime-local` value names, as `getTimezoneOffset` counts. */
function offsetOn(value: string): number {
	let date = value === "" ? new Date() : new Date(value);
	return Number.isNaN(date.getTime()) ? new Date().getTimezoneOffset() : date.getTimezoneOffset();
}

/** The field and its hidden offset, named `at` and `offset`. */
export const LocalTimeField = clientEntry(
	import.meta.url,
	function LocalTimeField(handle: Handle<LocalTimeFieldProps>) {
		let value = "";
		let offset = 0;
		let hydrated = false;

		handle.queueTask(() => {
			value = localValue(handle.props.value);
			offset = offsetOn(value);
			hydrated = true;
			void handle.update();
		});

		return () => (
			<>
				<Input
					id={handle.props.id}
					type="datetime-local"
					name="at"
					form={handle.props.form}
					value={value}
					disabled={!hydrated}
					mix={[
						on("input", (event) => {
							value = (event.currentTarget as HTMLInputElement).value;
							offset = offsetOn(value);
							void handle.update();
						}),
					]}
				/>
				<input type="hidden" name="offset" form={handle.props.form} value={String(offset)} />
			</>
		);
	},
);
