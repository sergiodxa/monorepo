/**
 * A roll of film on black paper with its pick ringed in grease pencil, and a strip of the same
 * frames between sprocket holes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { storyPhoto } from "../test/story-page.js";

import { ContactSheet, FilmStrip } from "./contact-sheet.js";

/** Twelve frames, each the hue of its scene. */
const FRAMES = [200, 210, 30, 40, 190, 280, 290, 60, 150, 160, 20, 220];

export default {
	contactSheet: () => (
		<ContactSheet aria-label="Roll 12, Portra 400" mix={css({ maxInlineSize: "44rem" })}>
			{FRAMES.map((hue, index) => (
				<ContactSheet.Frame key={hue} pick={index === 4 ? "My pick" : undefined}>
					<ContactSheet.Print>
						<img src={storyPhoto(hue, 300, 400)} alt={`Frame ${index * 2 + 1}`} />
					</ContactSheet.Print>
					<ContactSheet.Number>
						{index * 2 + 1} · {index * 2 + 1}A
					</ContactSheet.Number>
				</ContactSheet.Frame>
			))}
		</ContactSheet>
	),
	filmStrip: () => (
		<FilmStrip aria-hidden="true" mix={css({ maxInlineSize: "44rem" })}>
			{FRAMES.slice(0, 8).map((hue) => (
				<FilmStrip.Frame key={hue}>
					<img src={storyPhoto(hue, 300, 400)} alt="" />
				</FilmStrip.Frame>
			))}
		</FilmStrip>
	),
} satisfies Stories;
