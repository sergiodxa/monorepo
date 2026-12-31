/**
 * A terminal that types its own session and starts over: a test with a passing run on a code
 * card, and a shell where a command fails.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { TypedTerminal } from "./typed-terminal.js";

export default {
	shell: () => (
		<div mix={css({ maxInlineSize: "32rem", marginInline: "auto" })}>
			<TypedTerminal
				aria-label="A deploy that fails, then lands"
				prompt="$"
				lines={[
					{ kind: "input", text: "beacon deploy" },
					{ kind: "output", text: "Building 42 files", status: "muted" },
					{ kind: "output", text: "✗ DATABASE_URL is missing", status: "fail" },
					{ kind: "input", text: "beacon deploy --env production" },
					{ kind: "output", text: "✓ Live in 11.4s", status: "ok" },
				]}
			>
				<TypedTerminal.Title>zsh</TypedTerminal.Title>
			</TypedTerminal>
		</div>
	),
	codeCard: () => (
		<div mix={css({ maxInlineSize: "32rem", marginInline: "auto" })}>
			<TypedTerminal
				variant="code"
				aria-label="A sign-in spec and its run"
				lines={[
					{ kind: "input", text: 'visit "/login"' },
					{ kind: "input", text: 'fill "Email" with "ada@example.com"' },
					{ kind: "input", text: 'click "Sign in"' },
					{ kind: "input", text: 'see "Welcome back, Ada"' },
					{ kind: "output", text: "✓ 4 steps · 2.1s", status: "ok" },
				]}
			>
				<TypedTerminal.Title>specs/sign-in.spec</TypedTerminal.Title>
			</TypedTerminal>
		</div>
	),
} satisfies Stories;
