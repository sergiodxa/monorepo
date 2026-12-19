/**
 * Google reCAPTCHA's v2 checkbox as a `remix/component` component: the container Google's script
 * renders into, then the script, so a full page load works without app script. The container is
 * a client entry that draws the checkbox when a frame swaps the form in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { EntryComponent, Handle } from "@remix-run/component";

import { clientEntry, ref } from "@remix-run/component";

import { mountWidget } from "./lib/widget-script.js";

/** Google's loader, which renders every `.g-recaptcha` container once it runs. */
const RECAPTCHA_SCRIPT_SRC = "https://www.google.com/recaptcha/api.js";

/** The props {@link ReCaptchaWidget} accepts. */
export namespace ReCaptchaWidget {
	/** The widget's configuration; an unset option keeps Google's default. */
	export interface Props {
		/** A v2 checkbox site key, safe to embed in HTML. */
		siteKey: string;
		/** @default "light" */
		theme?: "light" | "dark";
		/** @default "normal" */
		size?: "normal" | "compact";
		/** The widget's position in the page's tab order. */
		tabIndex?: number;
		/** A language code such as `pt-BR`; unset, Google follows the visitor's browser. */
		language?: string;
		/** The response's CSP nonce, for a policy that allows scripts by nonce. */
		nonce?: string;
	}
}

/** The props {@link ReCaptchaMount} accepts. */
export namespace ReCaptchaMount {
	/** The widget's configuration without the nonce, which stays out of the hydration data. */
	export type Props = Omit<ReCaptchaWidget.Props, "nonce">;
}

/**
 * The loader's URL for `language`. The first script on a page wins, so its language applies
 * to every widget there.
 */
function scriptSrc(language: string | undefined): string {
	return language
		? `${RECAPTCHA_SCRIPT_SRC}?hl=${encodeURIComponent(language)}`
		: RECAPTCHA_SCRIPT_SRC;
}

/**
 * The checkbox's container. Google's script draws it on a full page load; once hydrated,
 * a container a frame swapped in still empty is drawn explicitly, loading the script the first
 * time the page needs it. {@link ReCaptchaWidget} renders it; apps register its module only.
 */
export const ReCaptchaMount: EntryComponent<ReCaptchaMount.Props> = clientEntry(
	"@sdxc/captcha/recaptcha/ui#ReCaptchaMount",
	function ReCaptchaMount(handle: Handle<ReCaptchaMount.Props>) {
		let widget = ref((node, signal) => {
			let { siteKey, theme, size, tabIndex, language } = handle.props;
			mountWidget(
				node,
				signal,
				{ src: scriptSrc(language), global: "grecaptcha", callback: "__sdxcReCaptchaReady" },
				{ sitekey: siteKey, theme, size, tabindex: tabIndex },
			);
		});

		return () => {
			let { siteKey, theme, size, tabIndex } = handle.props;

			return (
				<div
					class="g-recaptcha"
					data-sitekey={siteKey}
					data-theme={theme}
					data-size={size}
					data-tabindex={tabIndex === undefined ? undefined : String(tabIndex)}
					mix={[widget]}
				/>
			);
		};
	},
);

/**
 * Renders the checkbox container followed by Google's loader, the order its automatic
 * render needs, since the loader looks for containers already parsed above it. A frame swap
 * leaves the loader inert, and the container draws itself once the app registers its module.
 *
 * @param handle - Component handle exposing the widget's props
 * @returns A render function producing the widget's markup
 * @example <ReCaptchaWidget siteKey={siteKey} theme="dark" />
 */
export function ReCaptchaWidget(handle: Handle<ReCaptchaWidget.Props>) {
	return () => {
		let { nonce, ...props } = handle.props;

		return (
			<>
				<ReCaptchaMount {...props} />
				<script src={scriptSrc(props.language)} async defer nonce={nonce} />
			</>
		);
	};
}
