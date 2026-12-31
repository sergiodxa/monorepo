/**
 * The icon gallery's parts: the controls, the grid whole and restyled, an icon's
 * detail, and the dialog a tile opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories, StoryFrames } from "@sdxc/stories";

import { DEFAULT_ICON_STYLE } from "~/app/services/icon-style";
import { renderIconSvg } from "~/app/services/icon-svg";
import { listIcons } from "~/app/services/icons";
import { StoryBlock } from "~/app/test/stories";
import IconControls from "~/resources/components/icon-controls";
import IconDetail from "~/resources/components/icon-detail";
import IconDialog from "~/resources/components/icon-dialog";
import IconGrid, { ICON_FRAME_ATTRIBUTE } from "~/resources/components/icon-grid";
import IconSprite from "~/resources/components/icon-sprite";

/** The first few dozen icons, enough to fill a screen. */
const ICONS = listIcons().slice(0, 48);

/** The icon the detail stories show. */
const ICON = ICONS[0];
if (ICON === undefined) throw new Error("The catalogue has no icons");

/** A thin, large, coloured drawing. */
const RESTYLED = {
	size: 48,
	strokeWidth: 1,
	absoluteStrokeWidth: true,
	color: "#b4232a",
};

/** The icon's markup, as the detail prints it for copying. */
const SVG = await renderIconSvg(ICON.name, DEFAULT_ICON_STYLE);

/** The same markup drawn thin, large and coloured. */
const RESTYLED_SVG = await renderIconSvg(ICON.name, RESTYLED);

/** The gallery as the page draws it, with the parts a tile's click needs. */
const GALLERY = (
	<>
		<IconSprite />
		<IconGrid id="story-icons" icons={ICONS} query="" style={DEFAULT_ICON_STYLE} />
		<IconDialog id="story-icon" gridId="story-icons" frameAttribute={ICON_FRAME_ATTRIBUTE} />
	</>
);

/** What the dialog's frame loads for any tile. */
export const frames = {
	[`/frames/icons/${ICON.name}`]: () => (
		<IconDetail icon={ICON} style={DEFAULT_ICON_STYLE} svg={SVG} />
	),
} satisfies StoryFrames;

export default {
	controls: () => (
		<StoryBlock>
			<IconControls
				action="#gallery"
				gridId="story-icons"
				query=""
				{...DEFAULT_ICON_STYLE}
				matching={1700}
				total={1700}
				version="1.0.0"
			/>
		</StoryBlock>
	),
	controlsNarrowed: () => (
		<StoryBlock>
			<IconControls
				action="#gallery"
				gridId="story-icons"
				query="arrow"
				{...RESTYLED}
				matching={1}
				total={1700}
				version="1.0.0"
			/>
		</StoryBlock>
	),
	grid: () => <StoryBlock>{GALLERY}</StoryBlock>,
	gridRestyled: () => (
		<StoryBlock>
			<IconSprite />
			<IconGrid id="story-icons" icons={ICONS} query="" style={RESTYLED} />
		</StoryBlock>
	),
	dialogOpen: () => <StoryBlock press="#story-icons a">{GALLERY}</StoryBlock>,
	detail: () => (
		<StoryBlock>
			<IconDetail icon={ICON} style={DEFAULT_ICON_STYLE} svg={SVG} />
		</StoryBlock>
	),
	detailRestyled: () => (
		<StoryBlock>
			<IconDetail icon={ICON} style={RESTYLED} svg={RESTYLED_SVG} />
		</StoryBlock>
	),
} satisfies Stories;
