/**
 * Customer logos set inside a sentence, at the height of its words.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Wordmark } from "../test/wordmark.js";

import { LogoSentence } from "./logo-sentence.js";

export default {
	threeCustomers: () => (
		<LogoSentence mix={css({ "--logo-scale": "1.35" })}>
			Trusted by{" "}
			<span mix={css({ whiteSpace: "nowrap" })}>
				<Wordmark name="Northwind" glyph="ring" width={123} />,
			</span>{" "}
			<span mix={css({ whiteSpace: "nowrap" })}>
				<Wordmark name="Voltage" glyph="bolt" width={98} />,
			</span>{" "}
			<Wordmark name="Fernway" glyph="leaf" width={106} /> and 2,000 on-call teams.
		</LogoSentence>
	),
} satisfies Stories;
