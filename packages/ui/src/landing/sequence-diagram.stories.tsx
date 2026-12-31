/**
 * Messages between parties, drawn one after another before the outcome settles: a sign-in between
 * three, and a short exchange between two.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { KeyRoundIcon, LockIcon, MonitorIcon, ServerIcon } from "@sdxc/icons";

import { SequenceDiagram } from "./sequence-diagram.js";

export default {
	signIn: () => (
		<div mix={css({ maxInlineSize: "36rem", marginInline: "auto" })}>
			<SequenceDiagram
				aria-label="A PKCE sign-in, message by message"
				pauseLabel="Pause the animation"
				actors={[
					{ name: "Browser", icon: <MonitorIcon size={14} aria-hidden="true" /> },
					{ name: "Your app", icon: <ServerIcon size={14} aria-hidden="true" /> },
					{ name: "Authorization Server", icon: <KeyRoundIcon size={14} aria-hidden="true" /> },
				]}
				messages={[
					{ from: 0, to: 1, label: "Open the sign-in page", code: "GET /login" },
					{
						from: 1,
						to: 1,
						label: "Make a code verifier",
						code: "sha256Base64Url(codeVerifier)",
					},
					{ from: 1, to: 0, label: "Redirect with its challenge", code: "302 /authorize" },
					{ from: 0, to: 2, label: "Sign in and consent" },
					{ from: 2, to: 1, label: "Return a one-time code", code: "GET /callback?code=…" },
					{ from: 1, to: 2, label: "Trade code and verifier", code: "POST /token" },
					{ from: 2, to: 1, label: "Issue the tokens" },
				]}
			>
				<SequenceDiagram.Outcome>Signed in</SequenceDiagram.Outcome>
				<SequenceDiagram.Footnote>
					<LockIcon size={14} aria-hidden="true" />
					No client secret in the browser
				</SequenceDiagram.Footnote>
			</SequenceDiagram>
		</div>
	),
	twoParties: () => (
		<div mix={css({ maxInlineSize: "28rem", marginInline: "auto" })}>
			<SequenceDiagram
				aria-label="A webhook, delivered and acknowledged"
				actors={[{ name: "Beacon" }, { name: "Your server" }]}
				messages={[
					{ from: 0, to: 1, label: "Send the event", code: "POST /webhooks" },
					{ from: 1, to: 1, label: "Check the signature" },
					{ from: 1, to: 0, label: "Acknowledge it", code: "204" },
				]}
			/>
		</div>
	),
} satisfies Stories;
