/**
 * The `/u/sign-up` screen: an identifier, a password, and an optional display
 * name. Legal acknowledgement and any tenant-declared required profile field have
 * no backing configuration anywhere in this app yet, so this screen asks for
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { TurnstileWidget } from "@sdxc/captcha/turnstile/ui";
import { is, maxIs } from "@sdxc/u/size";
import { Button, Card, Form, TextField } from "@sdxc/ui";

import type { PasswordPolicy } from "~/app/models/tenant/passwords";

export namespace SignUpPage {
	export interface Props {
		t: Translate;
		/** Where the form posts back to, carrying `ui_locales` (when present) in its query. */
		action: string;
		policy: PasswordPolicy;
		/** The platform's Turnstile site key, rendered unconditionally — sign-up always challenges. */
		turnstileSiteKey: string;
		/** The response's CSP nonce, for the widget's loader script. */
		turnstileNonce?: string;
		issues?: ReadonlyArray<Form.Issue>;
	}
}

/**
 * Renders the sign-up form inside a centered card.
 *
 * @param handle - Component handle exposing the screen's props.
 * @returns A render function producing the sign-up screen's markup.
 */
export function SignUpPage(handle: Handle<SignUpPage.Props>) {
	return () => {
		let { t, action, policy, turnstileSiteKey, turnstileNonce, issues } = handle.props;

		return (
			<Card mix={[is("100%"), maxIs("24rem")]}>
				<Card.Header>
					<Card.Title>{t("hostedSignUp.title")}</Card.Title>
					<Card.Description>
						{t("hostedSignUp.passwordHint", { minLength: policy.minLength })}
					</Card.Description>
				</Card.Header>

				<Card.Content>
					<Form method="post" action={action} issues={issues}>
						<TextField name="email" type="email" required autoComplete="email">
							<TextField.Label>{t("hostedSignUp.identifier.label")}</TextField.Label>
						</TextField>

						<TextField name="password" type="password" required autoComplete="new-password">
							<TextField.Label>{t("hostedSignUp.password.label")}</TextField.Label>
						</TextField>

						<TextField name="name" type="text" autoComplete="name">
							<TextField.Label>{t("hostedSignUp.name.label")}</TextField.Label>
						</TextField>

						<TurnstileWidget siteKey={turnstileSiteKey} nonce={turnstileNonce} />

						<Button type="submit" color="brand" mix={[is("100%")]}>
							{t("hostedSignUp.submit")}
						</Button>
					</Form>
				</Card.Content>
			</Card>
		);
	};
}
