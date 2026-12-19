/**
 * hCaptcha's widget as a `remix/component` component: the container hCaptcha's script renders
 * into, then the script, so a full page load works without app script. The container is a
 * client entry that draws the widget when a frame swaps the form in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { EntryComponent, Handle } from "@remix-run/component";

import { clientEntry, ref } from "@remix-run/component";

import { mountWidget } from "./lib/widget-script.js";

/** hCaptcha's loader, which renders every `.h-captcha` container once it runs. */
const HCAPTCHA_SCRIPT_SRC = "https://js.hcaptcha.com/1/api.js";

/** The props {@link HCaptchaWidget} accepts. */
export namespace HCaptchaWidget {
	/** The widget's configuration; an unset option keeps hCaptcha's default. */
	export interface Props {
		/** The site key, safe to embed in HTML. */
		siteKey: string;
		/** @default "light" */
		theme?: "light" | "dark";
		/** @default "normal" */
		size?: "normal" | "compact";
		/** The widget's position in the page's tab order. */
		tabIndex?: number;
		/** A language code such as `es`; unset, hCaptcha follows the visitor's browser. */
		language?: string;
		/** The response's CSP nonce, for a policy that allows scripts by nonce. */
		nonce?: string;
	}
}

/** The props {@link HCaptchaMount} accepts. */
export namespace HCaptchaMount {
	/** The widget's configuration without the nonce, which stays out of the hydration data. */
	export type Props = Omit<HCaptchaWidget.Props, "nonce">;
}

/**
 * The loader's URL for `language`. The first script on a page wins, so its language applies
 * to every widget there.
 */
function scriptSrc(language: string | undefined): string {
	return language
		? `${HCAPTCHA_SCRIPT_SRC}?hl=${encodeURIComponent(language)}`
		: HCAPTCHA_SCRIPT_SRC;
}

/**
 * The widget's container. hCaptcha's script draws it on a full page load; once hydrated,
 * a container a frame swapped in still empty is drawn explicitly, loading the script the first
 * time the page needs it. {@link HCaptchaWidget} renders it; apps register its module only.
 */
export const HCaptchaMount: EntryComponent<HCaptchaMount.Props> = clientEntry(
	"@sdxc/captcha/hcaptcha/ui#HCaptchaMount",
	function HCaptchaMount(handle: Handle<HCaptchaMount.Props>) {
		let widget = ref((node, signal) => {
			let { siteKey, theme, size, tabIndex, language } = handle.props;
			mountWidget(
				node,
				signal,
				{ src: scriptSrc(language), global: "hcaptcha", callback: "__sdxcHCaptchaReady" },
				{ sitekey: siteKey, theme, size, tabindex: tabIndex },
			);
		});

		return () => {
			let { siteKey, theme, size, tabIndex } = handle.props;

			return (
				<div
					class="h-captcha"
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
 * Renders the widget container followed by hCaptcha's loader, the order its automatic
 * render needs, since the loader looks for containers already parsed above it. A frame swap
 * leaves the loader inert, and the container draws itself once the app registers its module.
 *
 * @param handle - Component handle exposing the widget's props
 * @returns A render function producing the widget's markup
 * @example <HCaptchaWidget siteKey={siteKey} theme="dark" />
 */
export function HCaptchaWidget(handle: Handle<HCaptchaWidget.Props>) {
	return () => {
		let { nonce, ...props } = handle.props;

		return (
			<>
				<HCaptchaMount {...props} />
				<script src={scriptSrc(props.language)} async defer nonce={nonce} />
			</>
		);
	};
}
