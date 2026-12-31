/**
 * A one-time code in a single field and split over six slots that move as you type, an expired code
 * and a longer invite code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry, on } from "@remix-run/component";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";

import { otpSlots } from "../mixins/index.js";

import { Button } from "./button.js";
import { Description } from "./description.js";
import { FieldError } from "./field-error.js";
import { Header } from "./header.js";
import { Label } from "./label.js";
import { Link } from "./link.js";
import { OtpField } from "./otp-field.js";

/** One position per digit of the code. */
const SLOTS = [1, 2, 3, 4, 5, 6];

/** Splits the code over slots, and lets the form go on once every slot is filled. */
export const SplitCode = clientEntry(import.meta.url, function SplitCode(handle: Handle) {
	let code: string | null = null;

	return () => (
		<div mix={vstack({ gap: 4, align: "start" })}>
			<Header>One-time code</Header>
			<div
				role="group"
				aria-label="One-time code"
				mix={[
					hstack({ gap: 2, align: "center" }),
					otpSlots(),
					on<HTMLDivElement, "ui:otp-complete">("ui:otp-complete", (event) => {
						code = event.code;
						void handle.update();
					}),
				]}
			>
				{SLOTS.map((position) => (
					<OtpField
						key={position}
						length={position === 1 ? SLOTS.length : 1}
						pattern="[0-9]"
						data-otp-slot
						aria-label={`Digit ${position}`}
						autoComplete={position === 1 ? "one-time-code" : "off"}
						mix={is("2.75rem")}
					/>
				))}
			</div>
			<Description>Paste the whole code to fill every slot at once.</Description>
			<Button disabled={code === null}>
				{code === null ? "Enter the code" : `Verify ${code}`}
			</Button>
		</div>
	);
});

export default {
	oneField: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("20rem")]}>
			<Label htmlFor="code">One-time code</Label>
			<OtpField id="code" name="code" aria-describedby="code-hint" />
			<Description id="code-hint">
				We sent a six-digit code to sergio@example.com. <Link href="/login/resend">Resend</Link>.
			</Description>
		</div>
	),
	slots: () => <SplitCode />,
	invalid: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("20rem")]}>
			<Label htmlFor="expired-code">One-time code</Label>
			<OtpField
				id="expired-code"
				name="code"
				defaultValue="482913"
				aria-describedby="expired-code-error"
				aria-invalid="true"
			/>
			<FieldError id="expired-code-error">
				That code expired. We sent a new one to sergio@acme.com.
			</FieldError>
		</div>
	),
	inviteCode: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), maxIs("20rem")]}>
			<Label htmlFor="invite-code">Invite code</Label>
			<OtpField
				id="invite-code"
				name="inviteCode"
				length={8}
				inputMode="text"
				autoComplete="off"
				pattern="[A-Za-z0-9]*"
				defaultValue="ACME26QX"
			/>
		</div>
	),
} satisfies Stories;
