/**
 * Cloudflare Turnstile's widget as a `remix/component` component: the container Cloudflare's
 * script renders into, then the script itself, so a full page load works without app script.
 * The container is a client entry that draws the widget when a frame swaps the form in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { EntryComponent, Handle } from "@remix-run/component";

import { clientEntry, ref } from "@remix-run/component";

import { mountWidget } from "./lib/widget-script.js";

/** Cloudflare's Turnstile loader, which scans for `.cf-turnstile` once it runs. */
const TURNSTILE_SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js";

/** The props {@link TurnstileWidget} accepts. */
export namespace TurnstileWidget {
	/** The widget's configuration; an unset option keeps Cloudflare's default. */
	export interface Props {
		/** The widget's site key, safe to embed in HTML. */
		siteKey: string;
		/** A label Cloudflare reports back on verification, to match against the route. */
		action?: string;
		/** Opaque data Cloudflare reports back on verification. */
		cData?: string;
		/** @default "auto" */
		theme?: "auto" | "light" | "dark";
		/** @default "normal" */
		size?: "normal" | "flexible" | "compact";
		/** When the widget is visible; `interaction-only` shows it only when a visitor must act. */
		appearance?: "always" | "execute" | "interaction-only";
		/** A language code such as `es`, or `auto` for the visitor's browser language. */
		language?: string;
		/**
		 * The form field the token is written into, matching the server's `Turnstile` field.
		 *
		 * @default "cf-turnstile-response"
		 */
		field?: string;
		/** The response's CSP nonce, for a policy that allows scripts by nonce. */
		nonce?: string;
	}
}

/** The props {@link TurnstileMount} accepts. */
export namespace TurnstileMount {
	/** The widget's configuration without the nonce, which stays out of the hydration data. */
	export type Props = Omit<TurnstileWidget.Props, "nonce">;
}

/**
 * The widget's container. Cloudflare's script draws it on a full page load; once hydrated,
 * a container a frame swapped in still empty is drawn explicitly, loading the script the first
 * time the page needs it. {@link TurnstileWidget} renders it; apps register its module only.
 */
export const TurnstileMount: EntryComponent<TurnstileMount.Props> = clientEntry(
	"@sdxc/captcha/turnstile/ui#TurnstileMount",
	function TurnstileMount(handle: Handle<TurnstileMount.Props>) {
		let widget = ref((node, signal) => {
			let { siteKey, action, cData, theme, size, appearance, language, field } = handle.props;
			mountWidget(
				node,
				signal,
				{ src: TURNSTILE_SCRIPT_SRC, global: "turnstile", callback: "__sdxcTurnstileReady" },
				{
					sitekey: siteKey,
					action,
					cData,
					theme,
					size,
					appearance,
					language,
					"response-field-name": field,
				},
				"element",
			);
		});

		return () => {
			let { siteKey, action, cData, theme, size, appearance, language, field } = handle.props;

			return (
				<div
					class="cf-turnstile"
					data-sitekey={siteKey}
					data-action={action}
					data-cdata={cData}
					data-theme={theme}
					data-size={size}
					data-appearance={appearance}
					data-language={language}
					data-response-field-name={field}
					mix={[widget]}
				/>
			);
		};
	},
);

/**
 * Renders the widget container followed by Cloudflare's loader, the order its implicit
 * scan needs, since the loader looks for containers already parsed above it. A frame swap
 * leaves the loader inert, and the container draws itself once the app registers its module.
 *
 * @param handle - Component handle exposing the widget's props
 * @returns A render function producing the widget's markup
 * @example <TurnstileWidget siteKey={siteKey} action="sign-up" theme="auto" />
 */
export function TurnstileWidget(handle: Handle<TurnstileWidget.Props>) {
	return () => {
		let { nonce, ...props } = handle.props;

		return (
			<>
				<TurnstileMount {...props} />
				<script src={TURNSTILE_SCRIPT_SRC} async defer nonce={nonce} />
			</>
		);
	};
}
