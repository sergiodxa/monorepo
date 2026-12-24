/**
 * Text hidden until the reader asks for it. Inside a sentence it is a checkbox whose cover lifts when
 * checked, since a `<details>` cannot stand in a paragraph; among blocks it is a `<details>`. Both
 * arrive hidden from the server and open without script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, raw } from "@sdxc/u/general";
import { relative } from "@sdxc/u/layout";
import { pi } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { Disclosure } from "@sdxc/ui/disclosure";

import { Prose } from "../prose.js";
import { ArticleScope } from "../scope.js";
import { SPOILER_ATTRIBUTE } from "../spoiler-setting.js";

/** Types of {@link Spoiler}. */
export namespace Spoiler {
	/** What the tag and an infobox give it. */
	export interface Props {
		/** What the hidden text is about, shown before it opens; a spoiler inside a line shows none. */
		title?: string;
		/** @default "block" */
		display?: "block" | "inline";
		children?: RemixNode;
	}

	/** Whether what is inside already sits under a cover in a line of text. */
	export interface Context {
		covered: boolean;
	}
}

/**
 * Hides its children. A spoiler inside another one in the same line shows its text as part of the
 * outer, so one press reveals the sentence.
 */
export function Spoiler(handle: Handle<Spoiler.Props, Spoiler.Context>) {
	return () => {
		let { title, display, children } = handle.props;
		let { translate } = handle.context.get(ArticleScope);
		let outer = handle.context.get(Spoiler) as Spoiler.Context | undefined;
		handle.context.set({ covered: display === "inline" });

		if (display !== "inline") {
			return (
				<Disclosure {...{ [SPOILER_ATTRIBUTE]: "" }}>
					<Disclosure.Trigger>
						{title ? `${translate("spoiler.label")}: ${title}` : translate("spoiler.reveal")}
					</Disclosure.Trigger>
					<Disclosure.Panel>
						<Prose>{children}</Prose>
					</Disclosure.Panel>
				</Disclosure>
			);
		}

		if (outer?.covered) return <>{children}</>;

		return (
			<label
				title={translate("spoiler.reveal")}
				mix={[
					relative(),
					rounded("sm"),
					pi("0.2em"),
					cursor("pointer"),
					bg("neutral.tint"),
					raw({ boxDecorationBreak: "clone", WebkitBoxDecorationBreak: "clone" }),
					when("&:has(> input:not(:checked))", raw({ backgroundColor: "currentColor" })),
					when("& > input:not(:checked) + span", raw({ visibility: "hidden" })),
					when("&:has(> input:focus-visible)", outline({ color: "brand.ring", offset: 2 })),
				]}
			>
				<input
					type="checkbox"
					autoComplete="off"
					aria-label={translate("spoiler.reveal")}
					{...{ [SPOILER_ATTRIBUTE]: "" }}
					mix={[visuallyHidden()]}
				/>
				<span>{children}</span>
			</label>
		);
	};
}
