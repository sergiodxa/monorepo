/**
 * Shows and hides what is typed in a password field from the button beside it. The button
 * ships `hidden` and appears once script runs, since nothing else can change an input's type,
 * and the password is hidden again as its form leaves so a password manager can save it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MixinFactory } from "@remix-run/component";

import { createElement, createMixin, on } from "@remix-run/component";

import { DISABLED_SELECTOR } from "../utils/disabled-selector.js";

/**
 * Custom Invoker Command a reveal button declares beside a `commandfor` naming its password
 * input, so the markup says which field the button controls.
 */
export const REVEAL_PASSWORD_COMMAND = "--reveal-password" as const;

/**
 * Finds the input a reveal button's `commandfor` names, through the live reference or, where
 * the platform has none, by `id`.
 *
 * @param button The reveal button.
 */
function resolveRevealTarget(button: HTMLButtonElement): HTMLInputElement | undefined {
	let target =
		button.commandForElement ?? document.getElementById(button.getAttribute("commandfor") ?? "");
	return target instanceof HTMLInputElement ? target : undefined;
}

/**
 * Makes a button show and hide the password in its `commandfor` input. `aria-pressed` says
 * whether the password is readable and follows the input's `type` whoever changes it, so the
 * button keeps one label, such as "Show password".
 *
 * @returns A mixin descriptor for the button's `mix` prop.
 * @example
 * <input id="password" type="password" name="password" />
 * <button
 * 	type="button"
 * 	hidden
 * 	commandfor="password"
 * 	command={REVEAL_PASSWORD_COMMAND}
 * 	aria-label={t("password.show")}
 * 	aria-pressed="false"
 * 	mix={revealPassword()}
 * >
 * 	<EyeIcon />
 * </button>
 */
export const revealPassword: MixinFactory<HTMLButtonElement> = createMixin<HTMLButtonElement>(
	(handle) => {
		handle.addEventListener("insert", (event) => {
			let button = event.node;
			let input = resolveRevealTarget(button);
			if (!input) return;

			let sync = () => button.setAttribute("aria-pressed", String(input.type !== "password"));
			let observer = new MutationObserver(sync);
			observer.observe(input, { attributeFilter: ["type"] });
			handle.signal.addEventListener("abort", () => observer.disconnect());
			input.form?.addEventListener(
				"submit",
				() => {
					input.type = "password";
				},
				{ signal: handle.signal },
			);

			sync();
			button.hidden = false;
		});

		return () =>
			createElement(handle.element, {
				mix: [
					on<HTMLButtonElement, "click">("click", (event) => {
						let button = event.currentTarget;
						if (button.matches(DISABLED_SELECTOR)) return;

						let input = resolveRevealTarget(button);
						if (input) input.type = input.type === "password" ? "text" : "password";
					}),
				],
			});
	},
);
