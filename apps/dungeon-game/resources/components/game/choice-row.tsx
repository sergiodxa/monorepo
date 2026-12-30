/**
 * A row of a menu with a few choices side by side, for an option that takes one of them. The arrows, the
 * mouse and a screen reader all move the same radio buttons.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Language } from "~/app/services/play/language";

import { Pointer } from "./menu";
import { INK } from "./panel";
import { px } from "./pixel-icon";

/** How wide the names of the options are, so their values start in one column. */
export const NAME_WIDTH = 56;

/** One of the choices of a row. */
export interface RowChoice {
	value: string;
	text: string;
	/** The language of its text, when it is another than the page's. */
	lang?: Language;
}

namespace ChoiceRow {
	export interface Props {
		label: string;
		/** How wide its label is, in pixels of the menus. */
		width?: number;
		/** The option it changes. */
		name: "colors" | "fires" | "language" | "vibration" | "warnings" | "words";
		/** The choice in use. */
		value: string;
		choices: ReadonlyArray<RowChoice>;
	}
}

/** A few choices side by side, with the one in use lit. Left and right move between them. */
export function ChoiceRow(handle: Handle<ChoiceRow.Props>) {
	return () => {
		let { choices, label, name, value, width = NAME_WIDTH } = handle.props;
		return (
			<fieldset
				aria-label={label}
				mix={css({
					display: "flex",
					alignItems: "center",
					minInlineSize: "0",
					margin: `0 ${px(-4)}`,
					padding: `${px(2)} ${px(4)}`,
					border: "0",
					color: INK.quiet,
					"&:focus-within": { color: "#ffffff", background: INK.row },
					"&:focus-within > [data-pointer]": { visibility: "visible" },
				})}
			>
				<Pointer />
				<span aria-hidden="true" style={{ inlineSize: px(width) }}>
					{label}
				</span>
				<span mix={css({ display: "flex", gap: px(4) })}>
					{choices.map((choice) => (
						<label
							key={choice.value}
							lang={choice.lang}
							mix={css({
								position: "relative",
								alignContent: "center",
								minBlockSize: "var(--finger, 0px)",
								paddingInline: px(4),
								background: INK.well,
								outline: `${px(1)} solid ${INK.seam}`,
								cursor: "pointer",
								"&:has(:checked)": { color: INK.gold, outlineColor: INK.gold },
							})}
						>
							<input
								type="radio"
								name={name}
								value={choice.value}
								checked={choice.value === value}
								mix={css({
									position: "absolute",
									inset: "0",
									inlineSize: "100%",
									blockSize: "100%",
									margin: "0",
									opacity: "0",
									cursor: "pointer",
								})}
							/>
							{choice.text}
						</label>
					))}
				</span>
			</fieldset>
		);
	};
}
