/**
 * `apps social-cards`: draws every Malfoid app page's social card from the artwork `public/`
 * already serves and the fonts the repository carries, and writes each where its page's
 * `og:image` points. The cards depend only on those files, so a rerun rewrites the same bytes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

import type { Font, FontError } from "@sdxc/font";
import type { Image, ImageError } from "@sdxc/image";
import type { Result } from "@sdxc/result";

import { createCommand } from "@sdxc/cli";
import { parseFont } from "@sdxc/font";
import { instance } from "@sdxc/font/variations";
import { parseWoff2 } from "@sdxc/font/woff2";
import { encode as encodeJPEG } from "@sdxc/jpeg/encode";
import { isFailure, success } from "@sdxc/result";

import type { AppSocialCard } from "~/app/services/app-social-card";
import type { AppCard } from "~/resources/content/malfoid/social-cards";

import commandset from "~/app/commands";
import { images } from "~/app/initializers/images";
import { PROJECT_ROOT } from "~/app/initializers/local-database";
import { drawAppSocialCard } from "~/app/services/app-social-card";
import { APP_CARDS } from "~/resources/content/malfoid/social-cards";

/** The served directory the cards' paths start from, and the default output. */
const PUBLIC_DIRECTORY = "public";

/**
 * The faces, from the files the site serves and bundles: Source Serif 4 for the name and
 * the page's line, and the pages' variable Mona Sans fixed at its regular weight.
 */
const FONT_FILES = {
	serifSemibold: "resources/fonts/source-serif-4-semibold.ttf.bin",
	serif: "resources/fonts/source-serif-4-regular.ttf.bin",
	sans: "public/fonts/sans.woff2",
};

/**
 * Draws all the cards before writing any, so a missing artwork file or an unreadable font
 * leaves the checked-in cards as they were. `--out` stands in for `public/`.
 */
export default createCommand(commandset.apps["social-cards"], async (ctx) => {
	let fonts = await loadFonts();
	if (isFailure(fonts)) return fonts;

	let cards = APP_CARDS.filter((card) => !ctx.flags.app || card.family === ctx.flags.app);
	let files: Array<{ path: string; bytes: Uint8Array }> = [];
	for (let card of cards) {
		let artwork = await loadArtwork(card);
		if (isFailure(artwork)) return artwork;
		let image = await drawAppSocialCard(card, artwork.data, fonts.data);
		if (isFailure(image)) return image;
		let bytes = await encode(image.data);
		if (isFailure(bytes)) return bytes;
		files.push({ path: join(ctx.flags.out ?? PUBLIC_DIRECTORY, card.path), bytes: bytes.data });
	}

	for (let file of files) {
		let target = resolve(PROJECT_ROOT, file.path);
		await mkdir(dirname(target), { recursive: true });
		await writeFile(target, file.bytes);
		ctx.stdout(`Wrote ${file.path} (${Math.round(file.bytes.length / 1024)} KB)\n`);
	}
	return success(undefined);
});

/** The three faces a card is set in; a font that fails to parse fails the run. */
async function loadFonts(): Promise<Result<AppSocialCard.Fonts, FontError>> {
	let serifSemibold = parseFont(await readProjectFile(FONT_FILES.serifSemibold));
	if (isFailure(serifSemibold)) return serifSemibold;
	let serif = parseFont(await readProjectFile(FONT_FILES.serif));
	if (isFailure(serif)) return serif;
	let variable = parseWoff2(await readProjectFile(FONT_FILES.sans));
	if (isFailure(variable)) return variable;
	let sans: Result<Font, FontError> = instance(variable.data, { wght: 400 });
	if (isFailure(sans)) return sans;
	return success({ serifSemibold: serifSemibold.data, serif: serif.data, sans: sans.data });
}

/** The card's artwork files under `public/`, decoded in the order the card names them. */
async function loadArtwork(card: AppCard): Promise<Result<Image[], ImageError>> {
	let paths =
		card.artwork.kind === "puzzle"
			? [card.artwork.path]
			: card.artwork.stickers.map((id) => `apps/malfoid/stickers/${id}-480.webp`);
	let decoded: Image[] = [];
	for (let path of paths) {
		let image = await images.decode(await readProjectFile(join(PUBLIC_DIRECTORY, path))).image();
		if (isFailure(image)) return image;
		decoded.push(image.data);
	}
	return success(decoded);
}

/** Keeps every color sample, so the small colored text and the rule stay sharp. */
async function encode(image: Image): Promise<Result<Uint8Array, ImageError>> {
	return await encodeJPEG(image, { quality: 86, subsampling: "4:4:4" }).bytes();
}

/** A file's bytes by its path from the app's root. */
async function readProjectFile(path: string): Promise<Uint8Array> {
	return new Uint8Array(await readFile(join(PROJECT_ROOT, path)));
}
