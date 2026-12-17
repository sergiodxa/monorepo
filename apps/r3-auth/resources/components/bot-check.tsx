/**
 * The check a form shows before its button: Cloudflare's Turnstile widget, why the last try was
 * refused, and what to do without JavaScript. Most people only see it pass on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { TurnstileWidget } from "@sdxc/captcha/turnstile/ui";
import { fg } from "@sdxc/u/color";
import { flex, flexCol, gap } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Alert, Text } from "@sdxc/ui";
import { css } from "remix/component";

import BotCheckWait from "~/resources/components/bot-check-wait";

export namespace BotCheck {
	export interface Props {
		/** The widget's public key. */
		siteKey: string;
		/** The response's nonce, which admits the widget's script. */
		nonce: string | undefined;
		language: string;
		/** Why the last try was refused, or `null`. */
		error: string | null;
		/** Said while a form sent early waits for the widget. */
		waiting: string;
		/** Said in the widget's place to someone without JavaScript. */
		noscript: string;
	}
}

/**
 * Renders the check. It goes inside the form it guards, right before the submit button. Cloudflare
 * draws the widget at least 300px wide, so it is scaled down on phones whose card is narrower.
 */
export function BotCheck(handle: Handle<BotCheck.Props>) {
	return () => {
		let { siteKey, nonce, language, error, waiting, noscript } = handle.props;

		return (
			<div mix={[flex(), flexCol(), gap(2)]}>
				{error && (
					<Alert color="danger">
						<Alert.Content>
							<Alert.Description>{error}</Alert.Description>
						</Alert.Content>
					</Alert>
				)}
				<div
					mix={css({
						transformOrigin: "top left",
						"@media (max-width: 381px)": { transform: "scale(0.97)" },
						"@media (max-width: 372px)": { transform: "scale(0.92)", marginBlockEnd: "-5px" },
						"@media (max-width: 357px)": { transform: "scale(0.79)", marginBlockEnd: "-14px" },
					})}
				>
					<TurnstileWidget siteKey={siteKey} nonce={nonce} language={language} size="flexible" />
				</div>
				<BotCheckWait message={waiting} />
				<noscript>
					<Text mix={[m(0), text("sm"), fg("neutral.muted")]}>{noscript}</Text>
				</noscript>
			</div>
		);
	};
}
