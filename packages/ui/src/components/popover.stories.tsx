/**
 * Popovers behind the buttons that open them: a filter form, a short note with an arrow, and one
 * opening to each side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { InfoIcon, SlidersHorizontalIcon } from "@sdxc/icons";
import { hstack, vstack } from "@sdxc/u/layout";
import { is, m, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { durations, fade } from "../animations/index.js";

import { Button } from "./button.js";
import { Header } from "./header.js";
import { Input } from "./input.js";
import { Label } from "./label.js";
import { OverlayArrow } from "./overlay-arrow.js";
import { Popover } from "./popover.js";
import { Separator } from "./separator.js";

/** The four sides a popover opens to. */
const SIDES = ["top", "left", "right", "bottom"] as const;

/** A form in a popover, with the button that opens it. */
function FilterPopover() {
	return () => (
		<>
			<Button commandfor="result-filters" command="toggle-popover" variant="outline">
				<SlidersHorizontalIcon />
				Filters
			</Button>
			<Popover id="result-filters" placement="bottom-start">
				<div mix={[vstack({ gap: 4, align: "stretch" }), is("18rem"), p(4)]}>
					<Header mix={m(0)}>Filter results</Header>
					<div mix={vstack({ gap: 2, align: "stretch" })}>
						<Label htmlFor="filter-query">Contains</Label>
						<Input id="filter-query" name="query" placeholder="middleware" />
					</div>
					<div mix={vstack({ gap: 2, align: "stretch" })}>
						<Label htmlFor="filter-from">Since</Label>
						<Input id="filter-from" name="from" type="date" />
					</div>
					<Label mix={hstack({ gap: 2, align: "center" })}>
						<input type="checkbox" name="archived" />
						Include archived
					</Label>
					<Separator />
					<div mix={hstack({ gap: 2, justify: "end" })}>
						<Button commandfor="result-filters" command="hide-popover" variant="ghost" size="sm">
							Cancel
						</Button>
						<Button commandfor="result-filters" command="hide-popover" size="sm">
							Apply
						</Button>
					</div>
				</div>
			</Popover>
		</>
	);
}

/** A note whose arrow points at the button that opens it. */
function RetentionNote() {
	return () => (
		<div mix={css({ paddingBlockStart: "10rem", display: "grid", justifyItems: "center" })}>
			<Button commandfor="retention-note" command="toggle-popover" variant="outline">
				<InfoIcon />
				Why is this limited?
			</Button>
			<Popover id="retention-note" placement="top" mix={fade({ duration: durations.normal })}>
				<OverlayArrow placement="top">
					<svg width={12} height={12} viewBox="0 0 12 12">
						<path d="M0 0 L6 6 L12 0" />
					</svg>
				</OverlayArrow>
				<div mix={[vstack({ gap: 2, align: "start" }), is("16rem"), p(4)]}>
					<p mix={[m(0), text("sm"), weight("medium")]}>Retention</p>
					<p mix={[m(0), text("sm")]}>
						Search reaches back ninety days on this plan. Older records stay exportable.
					</p>
				</div>
			</Popover>
		</div>
	);
}

export default {
	filterForm: () => <FilterPopover />,
	noteWithArrow: () => <RetentionNote />,
	placements: () => (
		<div
			mix={css({
				display: "grid",
				gridTemplateColumns: "repeat(2, max-content)",
				justifyContent: "center",
				gap: "1rem",
				paddingBlock: "5rem",
			})}
		>
			{SIDES.map((side) => (
				<div key={side}>
					<Button commandfor={`popover-${side}`} command="toggle-popover" variant="outline">
						{side}
					</Button>
					<Popover id={`popover-${side}`} placement={side}>
						<p mix={[m(0), p(3), text("sm")]}>Opens to the {side}</p>
					</Popover>
				</div>
			))}
		</div>
	),
	open: () => (
		<div data-story-press="[command=toggle-popover]">
			<FilterPopover />
		</div>
	),
	openWithArrow: () => (
		<div data-story-press="[command=toggle-popover]">
			<RetentionNote />
		</div>
	),
} satisfies Stories;
