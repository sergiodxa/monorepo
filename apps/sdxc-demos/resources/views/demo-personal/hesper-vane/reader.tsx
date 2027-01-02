/**
 * The serial reader's two forms: the reading settings, drawn from the kit's specimen chips with
 * this house's sizes, measures, papers and faces, and the bookmark. Each is a plain POST form
 * that keeps its choice in a cookie, so the pages follow it without a script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { raw } from "@sdxc/u/general";
import { hover, when } from "@sdxc/u/state";
import { ReaderSettings } from "@sdxc/ui/reading";

import type { ReaderPrefs } from "~/resources/views/demo-personal/hesper-vane/theme";

import { focusRing, smallCaps } from "~/resources/views/demo-personal/hesper-vane/frame";
import { MEASURES, SIZES } from "~/resources/views/demo-personal/hesper-vane/theme";

/** Each paper as its option shows it: its name, and the swatch of it the chip is drawn in. */
const PAPER_OPTIONS: readonly {
	value: ReaderPrefs["paper"];
	label: string;
	sample?: Record<string, string>;
}[] = [
	{ value: "auto", label: "device" },
	{
		value: "light",
		label: "white",
		sample: { backgroundColor: "oklch(0.982 0.009 82)", color: "oklch(0.22 0.014 56)" },
	},
	{
		value: "sepia",
		label: "sepia",
		sample: { backgroundColor: "oklch(0.925 0.036 78)", color: "oklch(0.27 0.035 52)" },
	},
	{
		value: "dark",
		label: "night",
		sample: { backgroundColor: "oklch(0.19 0.01 60)", color: "oklch(0.9 0.014 80)" },
	},
];

namespace SettingsForm {
	export interface Props {
		prefs: ReaderPrefs;
		/** Where the form posts: the page it sits on, which it returns to. */
		action: string;
		/** Acknowledges a save that just landed, in the line under the button. */
		saved?: boolean;
	}
}

/**
 * The reader's settings as one POST form: size, measure, paper and face, each option a
 * specimen of itself. Saving keeps them in a cookie, so every chapter (and the paper of every
 * page) follows them without a script.
 */
export function SettingsForm(handle: Handle<SettingsForm.Props>) {
	return () => {
		let { action, prefs, saved = false } = handle.props;
		return (
			<ReaderSettings action={action} data-slot="hesper-vane-settings">
				<input type="hidden" name="intent" value="reader" />
				<ReaderSettings.Choice name="size" value={prefs.size}>
					<ReaderSettings.Legend>Size</ReaderSettings.Legend>
					{Object.entries(SIZES).map(([value, size]) => (
						<ReaderSettings.Option value={value}>
							<ReaderSettings.Sample style={{ fontSize: `calc(${size} * 0.95)` }}>
								Aa
							</ReaderSettings.Sample>
							<span mix={[visuallyHidden()]}>{sizeName(value)}</span>
						</ReaderSettings.Option>
					))}
				</ReaderSettings.Choice>
				<ReaderSettings.Choice name="measure" value={prefs.measure}>
					<ReaderSettings.Legend>Line length</ReaderSettings.Legend>
					{Object.keys(MEASURES).map((value) => (
						<ReaderSettings.Option value={value} mix={[smallCaps()]}>
							{value}
						</ReaderSettings.Option>
					))}
				</ReaderSettings.Choice>
				<ReaderSettings.Choice name="paper" value={prefs.paper}>
					<ReaderSettings.Legend>Paper</ReaderSettings.Legend>
					{PAPER_OPTIONS.map((option) => (
						<ReaderSettings.Option value={option.value} style={option.sample} mix={[smallCaps()]}>
							{option.label}
						</ReaderSettings.Option>
					))}
				</ReaderSettings.Choice>
				<ReaderSettings.Choice name="face" value={prefs.face}>
					<ReaderSettings.Legend>Face</ReaderSettings.Legend>
					<ReaderSettings.Option value="serif" mix={[smallCaps()]}>
						serif
					</ReaderSettings.Option>
					<ReaderSettings.Option
						value="sans"
						mix={[smallCaps(), raw({ fontFamily: "var(--hv-sans)" })]}
					>
						sans
					</ReaderSettings.Option>
				</ReaderSettings.Choice>
				<ReaderSettings.Actions>
					<button
						type="submit"
						mix={[
							raw({
								font: "inherit",
								padding: "0.5rem 1.25rem",
								border: "1px solid var(--hv-ink)",
								borderRadius: "999px",
								backgroundColor: "var(--hv-ink)",
								color: "var(--hv-paper)",
								cursor: "pointer",
							}),
							smallCaps(),
							hover(raw({ backgroundColor: "var(--hv-accent)", borderColor: "var(--hv-accent)" })),
							focusRing(),
						]}
					>
						Set the page
					</button>
					<span
						role="status"
						mix={[
							raw({
								fontSize: "0.875rem",
								fontStyle: "italic",
								color: saved ? "var(--hv-accent)" : "var(--hv-soft)",
							}),
						]}
					>
						{saved
							? "Saved. Every chapter on this device follows these now."
							: "Kept in a cookie on this device. Nothing else is stored."}
					</span>
				</ReaderSettings.Actions>
			</ReaderSettings>
		);
	};
}

/** A size key's spoken name, for the chips that only show a specimen. */
function sizeName(value: string): string {
	if (value === "s") return "small";
	if (value === "l") return "large";
	if (value === "xl") return "largest";
	return "medium";
}

namespace PlaceForm {
	export interface Props {
		/** Where the form posts: the chapter it sits on. */
		action: string;
		story: string;
		chapter: string;
		/** Marks the button pressed when this chapter is already the reader's place. */
		kept: boolean;
		/** Acknowledges the place that was just kept, under the button. */
		saved?: boolean;
	}
}

/** "Keep my place here": a one-button form that sets the story's bookmark to this chapter. */
export function PlaceForm(handle: Handle<PlaceForm.Props>) {
	return () => {
		let { action, chapter, kept, saved = false, story } = handle.props;
		return (
			<form method="post" action={action} data-slot="hesper-vane-place">
				<input type="hidden" name="intent" value="place" />
				<input type="hidden" name="story" value={story} />
				<input type="hidden" name="chapter" value={chapter} />
				<button
					type="submit"
					aria-pressed={kept ? "true" : "false"}
					mix={[
						raw({
							font: "inherit",
							fontStyle: "italic",
							padding: "0.5rem 1rem",
							border: "1px solid var(--hv-rule)",
							borderRadius: "999px",
							backgroundColor: "transparent",
							color: "var(--hv-ink)",
							cursor: "pointer",
						}),
						hover(raw({ borderColor: "var(--hv-accent)", color: "var(--hv-accent)" })),
						when(
							"&[aria-pressed=true]",
							raw({ borderColor: "var(--hv-accent)", color: "var(--hv-accent)" }),
						),
						focusRing(),
					]}
				>
					{kept ? "❦ Your place is kept here" : "❦ Keep my place here"}
				</button>
				{saved && kept ? (
					<p
						role="status"
						mix={[
							raw({
								margin: "0.5rem 0 0",
								fontSize: "0.875rem",
								fontStyle: "italic",
								color: "var(--hv-soft)",
							}),
						]}
					>
						The library and the story’s page will offer this chapter next time.
					</p>
				) : null}
			</form>
		);
	};
}
