/**
 * The picture drawn for a person who has none: with the letter of their name, in the colors of two
 * accounts, and with the colors alone for someone who gave no name yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { maxIs } from "@sdxc/u/size";

import DefaultAvatar from "~/resources/components/default-avatar";

/** Colors as an account's id composes them: near each other and light, with a dark ink. */
const WARM = {
	background: "#ff7a5c",
	spots: [
		{ color: "#ffb04a", x: 120, y: 150, radius: 320 },
		{ color: "#f0609a", x: 400, y: 380, radius: 290 },
		{ color: "#ffe08a", x: 360, y: 90, radius: 250 },
	],
	ink: "#4a1408",
};

/** The colors of another account. */
const COOL = {
	background: "#4fb0ff",
	spots: [
		{ color: "#58d6d0", x: 400, y: 140, radius: 320 },
		{ color: "#7a8cff", x: 110, y: 400, radius: 290 },
		{ color: "#b4f0c8", x: 150, y: 100, radius: 250 },
	],
	ink: "#08264a",
};

/** The drawing at a size that fits any window; pages show it as a small image. */
function Drawing(handle: Handle<{ colors: typeof WARM; letter: string }>) {
	return () => (
		<div mix={[maxIs("16rem"), raw({ "& > svg": { inlineSize: "100%", blockSize: "auto" } })]}>
			<DefaultAvatar {...handle.props.colors} letter={handle.props.letter} />
		</div>
	);
}

export default {
	letter: () => <Drawing colors={WARM} letter="A" />,
	otherAccount: () => <Drawing colors={COOL} letter="G" />,
	noName: () => <Drawing colors={COOL} letter="" />,
} satisfies Stories;
