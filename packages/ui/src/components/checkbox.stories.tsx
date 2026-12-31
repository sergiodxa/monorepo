/**
 * Token scopes under a parent box that shows when only some are picked, and every resting state of a
 * single box beside each other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { maxIs, pis } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { ariaChecked } from "../mixins/index.js";

import { Checkbox } from "./checkbox.js";
import { Separator } from "./separator.js";

/** The scopes a deploy token can be granted, in the order the form lists them. */
const SCOPES = [
	{ value: "read", label: "Read repositories", hint: "Clone and read metadata" },
	{ value: "write", label: "Write repositories", hint: "Push branches and tags" },
	{ value: "deploy", label: "Trigger deploys", hint: "Start a production release" },
	{ value: "secrets", label: "Read secrets", hint: "Decrypt environment values" },
];

/** Token scopes hydrated so the parent box follows the ones beneath it. */
export const TokenScopes = clientEntry(import.meta.url, function TokenScopes(handle: Handle) {
	let granted = new Set(["read"]);

	/** Records one scope's new state, so the parent box and the count follow it. */
	function toggle(value: string, checked: boolean) {
		if (checked) granted.add(value);
		else granted.delete(value);
		void handle.update();
	}

	return () => {
		let all = granted.size === SCOPES.length;
		let some = granted.size > 0 && !all;

		return (
			<div mix={[vstack({ gap: 3, align: "stretch" }), maxIs("26rem")]}>
				<span mix={[text("xs"), weight("semibold"), fg("neutral.muted")]}>Token scopes</span>
				<Checkbox
					checked={all}
					indeterminate={some}
					aria-checked={some ? "mixed" : all}
					mix={[
						ariaChecked(),
						on<HTMLInputElement, "change">("change", (event) => {
							granted = new Set(
								event.currentTarget.checked ? SCOPES.map((scope) => scope.value) : [],
							);
							void handle.update();
						}),
					]}
				>
					<span mix={weight("medium")}>Grant every scope</span>
				</Checkbox>
				<Separator />
				{SCOPES.map((scope) => (
					<Checkbox
						key={scope.value}
						name="scopes"
						value={scope.value}
						checked={granted.has(scope.value)}
						color={scope.value === "secrets" ? "danger" : "brand"}
						mix={[
							ariaChecked(),
							on<HTMLInputElement, "change">("change", (event) =>
								toggle(scope.value, event.currentTarget.checked),
							),
						]}
					>
						<span mix={vstack({ gap: 0, align: "start" })}>
							<span mix={text("sm")}>{scope.label}</span>
							<span mix={[text("xs"), fg("neutral")]}>{scope.hint}</span>
						</span>
					</Checkbox>
				))}
				<p mix={[pis(7), text("sm"), fg("neutral")]}>
					{granted.size} of {SCOPES.length} scopes granted
				</p>
			</div>
		);
	};
});

export default {
	someOfMany: () => <TokenScopes />,
	states: () => (
		<div mix={vstack({ gap: 3, align: "start" })}>
			<Checkbox name="digest">Send me the weekly digest</Checkbox>
			<Checkbox name="alerts" defaultChecked>
				Email me when a monitor goes down
			</Checkbox>
			<Checkbox name="flagged" color="danger" defaultChecked>
				Flag invoice INV-1042
			</Checkbox>
			<Checkbox name="agreement" aria-invalid="true">
				I accept the data processing agreement
			</Checkbox>
			<Checkbox name="beta" disabled>
				Join the editor beta
			</Checkbox>
			<Checkbox name="classic" disabled defaultChecked>
				Keep the classic Acme dashboard
			</Checkbox>
		</div>
	),
} satisfies Stories;
