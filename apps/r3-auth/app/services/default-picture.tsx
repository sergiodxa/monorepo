/**
 * Draws the picture of a person who has none: a gradient of their own, the same one every time,
 * with the letter of their name once they give one. The colors come from a digest of their account's
 * id, so they survive a change of name or address and say nothing about either.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Color } from "@sdxc/color";
import { sha256 } from "@sdxc/crypto";
import { unwrap } from "@sdxc/result";
import { renderToString } from "remix/component/server";

import type { SelectSubject } from "~/database/schema";

import { drawnLetter } from "~/app/services/person-letter";
import DefaultAvatar from "~/resources/components/default-avatar";

/** Reads a digest as a row of numbers from 0 to 1, each from bytes of its own. */
function readDigest(digest: Uint8Array): () => number {
	let view = new DataView(digest.buffer, digest.byteOffset, digest.byteLength);
	let at = 0;
	return () => {
		let value = view.getUint16(at) / 0xffff;
		at += 2;
		return value;
	};
}

/**
 * Chooses the colors and where they go. The hues are near each other and every one is light in
 * OKLCH, so any account gets colors that go together and that its dark ink can be read on.
 */
async function composeGradient(subjectId: string) {
	let next = readDigest(unwrap(await sha256(subjectId)));
	let hue = next() * 360;
	let step = (next() < 0.5 ? -1 : 1) * (35 + next() * 45);
	let color = (lightness: number, chroma: number, steps: number) =>
		Color.oklch(lightness, chroma, (hue + step * steps + 720) % 360)
			.toGamut()
			.toString("hex");
	let place = () => Math.round(64 + next() * 384);
	let spot = (fill: string, radius: number) => ({ color: fill, x: place(), y: place(), radius });

	return {
		background: color(0.74, 0.19, 0),
		spots: [
			spot(color(0.8, 0.17, 1), 320),
			spot(color(0.68, 0.2, -0.6), 290),
			spot(color(0.89, 0.13, 1.5), 250),
		],
		ink: color(0.27, 0.09, 0),
	};
}

/** The person a picture is drawn for. */
type Person = Pick<SelectSubject, "id" | "display_name" | "username">;

/** Renders a person's drawing as SVG source. A name that is only their username adds no letter. */
export async function drawDefaultPicture(person: Person): Promise<string> {
	let colors = await composeGradient(person.id);
	return await renderToString(<DefaultAvatar {...colors} letter={drawnLetter(person)} />);
}

/** A person's drawing as a `data:` address, for a page that shows it before it is theirs. */
export async function defaultPictureSrc(person: Person): Promise<string> {
	return `data:image/svg+xml,${encodeURIComponent(await drawDefaultPicture(person))}`;
}
