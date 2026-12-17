/**
 * Client island: the field a new password is typed in, with a meter that reads its strength
 * on every keystroke and a button that suggests one. Both happen in this browser and are
 * advice; the server's policy decides when the form is submitted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PasswordStrength } from "@sdxc/password-policy/strength";
import type { SegmentedMeter as SegmentedMeterTypes } from "@sdxc/ui";
import type { CopyEvent } from "@sdxc/ui/mixins";
import type { Handle } from "remix/component";

import { CheckIcon, CopyIcon } from "@sdxc/icons";
import { generatePassword } from "@sdxc/password-policy/generate";
import { checkLength } from "@sdxc/password-policy/length";
import { estimatePasswordStrength } from "@sdxc/password-policy/strength";
import { isSuccess } from "@sdxc/result";
import { raw } from "@sdxc/u/general";
import { p } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Button, SegmentedMeter, TextField } from "@sdxc/ui";
import { COPY_COMMAND, copyToClipboard } from "@sdxc/ui/mixins";
import { clientEntry, on, ref } from "remix/component";

/** How long "Copied" stays before the button reads as copyable again. */
const CONFIRMATION_MS = 2000;

/** How full the meter is and its color, per reading. */
const READINGS: Record<PasswordStrength, { value: number; color: SegmentedMeterTypes.Color }> = {
	weak: { value: 1, color: "danger" },
	fair: { value: 2, color: "warning" },
	strong: { value: 3, color: "success" },
};

/**
 * Declared as a `type` to satisfy the serializable-props constraint a client entry's
 * props are checked against.
 */
export type NewPasswordFieldProps = {
	label: string;
	/** Shortest password the server accepts, the same floor the browser holds. */
	minLength: number;
	/** The rule shown until the password is long enough to read. */
	rule: string;
	/** Accessible name of the meter. */
	strengthLabel: string;
	/** What to say beside the meter for each reading. */
	strengths: Record<PasswordStrength, string>;
	/** The account's address, which makes a password built from it read as weak. */
	identifiers: string[];
	/** What the button that suggests a password says, and what follows once one is in the field. */
	/** Name of the button that shows the password. */
	showLabel: string;
	suggest: { offer: string; another: string; copy: string; copied: string; keep: string };
	/** Why the server refused the last password, shown until the person types again. */
	error: string | null;
};

/** Renders the password field, its meter, and one line that follows what is typed. */
export const NewPasswordField = clientEntry(
	import.meta.url,
	function NewPasswordField(handle: Handle<NewPasswordFieldProps>) {
		let password = "";
		let error = handle.props.error;
		let suggestion: string | null = null;
		let suggested = false;
		let ready = false;
		let copied = false;
		let input: HTMLInputElement | null = null;

		handle.queueTask(() => {
			ready = true;
			void handle.update();
		});

		/** Keeps the field at hand. */
		function connect(field: HTMLDivElement) {
			input = field.querySelector("input");
		}

		/** Puts a new random password in the field, readable so the person can keep it. */
		function suggest() {
			if (!input) return;
			suggestion = generatePassword();
			password = suggestion;
			input.value = suggestion;
			input.type = "text";
			suggested = true;
			error = null;
			void handle.update();
		}

		/** Says the password was copied, for a moment, once it is on the clipboard. */
		function confirmCopy(event: CopyEvent) {
			if (!event.success) return;
			copied = true;
			void handle.update();
			setTimeout(() => {
				copied = false;
				void handle.update();
			}, CONFIRMATION_MS);
		}

		/**
		 * Reads the password again and drops the refusal, which was about another one. An
		 * emptied suggestion leaves the field hiding what is typed next.
		 */
		function read(event: Event) {
			if (!(event.target instanceof HTMLInputElement)) return;
			password = event.target.value;
			if (password === "" && suggested) {
				event.target.type = "password";
				suggested = false;
			}
			error = null;
			void handle.update();
		}

		return () => {
			let {
				label,
				minLength,
				rule,
				strengthLabel,
				strengths,
				identifiers,
				showLabel,
				suggest: words,
			} = handle.props;
			let long = isSuccess(checkLength(password, { minLength }));
			let strength = long ? estimatePasswordStrength(password, { identifiers }) : null;
			let reading = strength ? READINGS[strength] : { value: 0, color: "neutral" as const };
			let message = strength ? strengths[strength] : rule;
			if (password === suggestion && strength !== "weak")
				message = copied ? words.copied : words.keep;

			return (
				<TextField
					type="password"
					name="password"
					required
					// oxlint-disable-next-line jsx-a11y/no-autofocus -- Only after a refused password, so the person lands on the field to fix.
					autoFocus={Boolean(handle.props.error)}
					autoComplete="new-password"
					minLength={minLength}
					mix={[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr)",
							"& > label": { gridArea: "1 / 1", alignSelf: "baseline" },
							'& > [data-slot="text-field-control"]': { gridArea: "2 / 1" },
							"--ui-text-field-reveal-inset": suggested ? "4.5rem" : undefined,
						}),
						ref(connect),
						on<HTMLDivElement, "input">("input", read),
					]}
				>
					<TextField.Label>{label}</TextField.Label>
					<TextField.Reveal aria-label={showLabel} title={showLabel} />
					{error && <TextField.Error>{error}</TextField.Error>}
					{!error && (
						<>
							<SegmentedMeter
								value={reading.value}
								max={3}
								segments={3}
								color={reading.color}
								aria-label={strengthLabel}
								aria-valuetext={message}
								mix={[
									raw({
										"--ui-segmented-meter-block-size": "0.25rem",
										"--ui-segmented-meter-gap": "0.25rem",
										"--ui-segmented-meter-radius": "999px",
									}),
								]}
							/>
							<TextField.Description role="status">{message}</TextField.Description>
						</>
					)}
					<Button
						type="button"
						color="brand"
						variant="ghost"
						mix={[
							text("sm"),
							raw({
								gridArea: "1 / 1",
								justifySelf: "end",
								alignSelf: "baseline",
								lineHeight: 1,
								minBlockSize: 0,
								blockSize: "auto",
								padding: 0,
								border: 0,
								"&, &:hover, &:active": { background: "none" },
								"&:hover": { textDecoration: "underline" },
								visibility: ready ? "visible" : "hidden",
							}),
							on("click", suggest),
						]}
					>
						{suggested ? words.another : words.offer}
					</Button>
					{suggested && (
						<Button
							type="button"
							size="sm"
							color="neutral"
							variant="ghost"
							aria-label={words.copy}
							title={words.copy}
							commandfor={input?.id}
							command={COPY_COMMAND}
							mix={[
								p(1),
								raw({ gridArea: "2 / 1", placeSelf: "center end", marginInlineEnd: "2.25rem" }),
								copyToClipboard(),
								on<HTMLButtonElement, "ui:copy">("ui:copy", confirmCopy),
							]}
						>
							{copied ? (
								<CheckIcon size={16} aria-hidden="true" />
							) : (
								<CopyIcon size={16} aria-hidden="true" />
							)}
						</Button>
					)}
				</TextField>
			);
		};
	},
);

export default NewPasswordField;
