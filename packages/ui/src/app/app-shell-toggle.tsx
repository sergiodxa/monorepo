/**
 * Island holding an app shell's collapse toggle: a native checkbox in a button-shaped label,
 * whose checked state the shell's styles read to draw the icon rail. Hydrated, it writes the
 * collapse cookie, answers ⌘B, closes the phone sheet on navigation and follows Esc back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { PanelLeftIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, fg, outline } from "@sdxc/u/color";
import { rounded, transition } from "@sdxc/u/effects";
import { cursor, raw } from "@sdxc/u/general";
import { items, justify, relative, shrink } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { bs, is } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";

import { hitArea } from "../styles/hit-area.js";

import type { AppShellSheetBelow } from "./mixins/app-shell-controls.js";

import { appShellControls, appShellQueries } from "./mixins/app-shell-controls.js";

/** Where the toggle hides for the sheet when `sheetBelow` is omitted. */
const DEFAULT_SHEET_BELOW: AppShellSheetBelow = "48rem";

/** Prop types for {@link AppShellToggle}. */
export namespace AppShellToggle {
	/** Plain data only, since the props cross into the browser with the island. */
	export type Props = {
		/** Whether the sidebar starts as the icon rail, read from the collapse cookie. */
		collapsed: boolean;
		/** The toggle's accessible name, such as "Collapse sidebar". */
		label: string;
		/** The cookie the state is written to. */
		cookieName: string;
		/** The path the cookie is sent under. @default "/" */
		cookiePath?: string;
		/** The sidebar's id, which the sheet opens and closes by. */
		sidebarId: string;
		/** The width under which the sidebar is a sheet and the toggle hides. @default "48rem" */
		sheetBelow?: AppShellSheetBelow;
	};
}

/**
 * Renders the toggle the shell's top bar shows from `sheetBelow`. `AppShell` places it; load
 * `@sdxc/ui/app/app-shell-toggle` in the browser entry so the cookie, ⌘B and Esc work.
 */
export const AppShellToggle: EntryComponent<AppShellToggle.Props> = clientEntry(
	"@sdxc/ui/app/app-shell-toggle#AppShellToggle",
	function AppShellToggle(handle: Handle<AppShellToggle.Props>) {
		return () => {
			let {
				collapsed,
				label,
				cookieName,
				cookiePath,
				sidebarId,
				sheetBelow = DEFAULT_SHEET_BELOW,
			} = handle.props;
			let { docked, sheet } = appShellQueries(sheetBelow);
			return (
				<label
					data-slot="app-shell-toggle"
					mix={[
						relative(),
						media(docked, raw({ display: "inline-flex" })),
						media(sheet, raw({ display: "none" })),
						items("center"),
						justify("center"),
						shrink(0),
						is("2rem"),
						bs("2rem"),
						hitArea(),
						rounded("md"),
						cursor("pointer"),
						fg("neutral.muted"),
						transition("color, background-color"),
						hover([bg("neutral.bg-tint-hover"), fg("neutral.emphasis")]),
						when("&:has(input:focus-visible)", outline({ color: "brand.ring", offset: 2 })),
						when("& > svg", [is("1rem"), bs("1rem")]),
					]}
				>
					<PanelLeftIcon aria-hidden="true" />
					<input
						type="checkbox"
						data-app-shell-collapse
						defaultChecked={collapsed}
						aria-label={label}
						aria-keyshortcuts="Meta+B Control+B"
						mix={[
							visuallyHidden(),
							appShellControls({ cookieName, cookiePath, sidebarId, sheetBelow }),
						]}
					/>
				</label>
			);
		};
	},
);
