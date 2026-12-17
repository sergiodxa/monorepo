/**
 * Which way in this browser used last, kept in its own cookie so the sign-in page can point at it
 * before knowing who is there. It names the way and never the person, and survives signing out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCookie } from "remix/cookie";

/** The ways in the sign-in page has a button for; an address leads to a password or a code. */
const WAYS = ["email", "passkey", "github"] as const;

/** A way in, by the button that starts it. */
export type SignInWay = (typeof WAYS)[number];

/** The button behind each first step a sign-in's `amr` can report. */
const WAY_OF_METHOD: Readonly<Record<string, SignInWay>> = {
	email: "email",
	pwd: "email",
	pop: "passkey",
	fed: "github",
};

/** Lasts a year from the last sign-in. A forged one only moves a badge. */
const cookie = createCookie("last_sign_in", {
	path: "/",
	httpOnly: true,
	secure: true,
	sameSite: "Lax",
	maxAge: 60 * 60 * 24 * 365,
});

/** The way this browser signed in last, or `null` when it never did. */
export async function readLastSignIn(request: Request): Promise<SignInWay | null> {
	let value = await cookie.parse(request.headers.get("Cookie"));
	return WAYS.find((way) => way === value) ?? null;
}

/**
 * Remembers the way a sign-in just began, on the response that completes it.
 *
 * @param methods - The sign-in's `amr` values, in the order they were proved.
 */
export async function rememberSignIn(
	response: Response,
	methods: readonly string[],
): Promise<Response> {
	let way = methods.map((method) => WAY_OF_METHOD[method]).find((value) => value !== undefined);
	if (way) response.headers.append("Set-Cookie", await cookie.serialize(way));
	return response;
}
