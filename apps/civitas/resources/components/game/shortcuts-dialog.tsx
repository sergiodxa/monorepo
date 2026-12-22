/**
 * The `?` window: every key the game answers, grouped the way the map groups its tools, read
 * from the same list the key handler and the rail cards read, so what it shows is what works.
 * A native modal dialog, closed by Esc, its button, or `?` again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Keyboard } from "@sdxc/ui";
import { css } from "remix/component";

import type { KeyAction, KeyGroup } from "./keys";
import type { Locale } from "./language";

import { DISPLAY_FONT, hudSurface } from "./hud";
import { KEY_BINDINGS, keyLabel } from "./keys";

/** The groups in the order the window lays them out: building first, then camera and time. */
const GROUPS: ReadonlyArray<KeyGroup> = [
	"zones",
	"land",
	"transport",
	"networks",
	"services",
	"camera",
	"time",
];

/** The bindings the window lists: number keys and arrows fold into one row each. */
interface Row {
	keys: string[];
	label: string;
}

/**
 * Each group's rows: one per binding, except the zoom levels and the arrows, which read as one
 * row each ("1–5", "↑ ↓ ← →") so the window stays a glance.
 */
export function shortcutRows(
	locale: Locale,
	name: (action: KeyAction) => string,
): Array<{ group: KeyGroup; rows: Row[] }> {
	return GROUPS.map((group) => {
		let rows: Row[] = [];
		let bindings = KEY_BINDINGS.filter((binding) => binding.group === group);
		let levels = bindings.filter((binding) => binding.action.kind === "zoom-level");
		let arrows = bindings.filter((binding) => binding.action.kind === "scroll");
		for (let binding of bindings) {
			if (binding === levels[0]) {
				rows.push({
					keys: [`${keyLabel(levels[0])}–${keyLabel(levels.at(-1) ?? levels[0])}`],
					label: locale.t("keys.actions.zoomLevel"),
				});
			} else if (binding === arrows[0]) {
				rows.push({ keys: arrows.map(keyLabel), label: locale.t("keys.actions.scroll") });
			} else if (!levels.includes(binding) && !arrows.includes(binding)) {
				rows.push({ keys: [keyLabel(binding)], label: name(binding.action) });
			}
		}
		return { group, rows };
	}).filter((section) => section.rows.length > 0);
}

/** The shortcuts window, closed until `?` or the Game menu opens it with `showModal()`. */
export function ShortcutsDialog(
	handle: Handle<{ id: string; locale: Locale; name: (action: KeyAction) => string }>,
) {
	return () => {
		let { id, locale, name } = handle.props;
		let { t } = locale;
		return (
			<dialog
				id={id}
				aria-labelledby={`${id}-title`}
				mix={[
					hudSurface(),
					css({
						inlineSize: "min(44rem, calc(100% - 2rem))",
						maxBlockSize: "calc(100% - 2rem)",
						padding: "1rem 1.25rem 1.25rem",
						borderRadius: "18px",
						color: "var(--hud-ink)",
						"&::backdrop": { background: "rgba(10, 12, 20, 0.45)" },
					}),
				]}
			>
				<header
					mix={css({
						display: "flex",
						alignItems: "center",
						justifyContent: "space-between",
						gap: "1rem",
						marginBlockEnd: "0.75rem",
					})}
				>
					<h2
						id={`${id}-title`}
						mix={css({ margin: "0", fontFamily: DISPLAY_FONT, fontSize: "1.25rem" })}
					>
						{t("keys.title")}
					</h2>
					<button
						type="button"
						commandfor={id}
						command="close"
						mix={css({
							border: "0",
							borderRadius: "8px",
							padding: "0.25rem 0.625rem",
							fontFamily: DISPLAY_FONT,
							fontWeight: "800",
							color: "var(--hud-ink)",
							background: "var(--hud-well)",
							cursor: "pointer",
						})}
					>
						{t("windows.close")}
					</button>
				</header>
				<div
					mix={css({
						display: "grid",
						gridTemplateColumns: "repeat(auto-fill, minmax(12.5rem, 1fr))",
						gap: "1rem 1.5rem",
					})}
				>
					{shortcutRows(locale, name).map(({ group, rows }) => (
						<section key={group} aria-labelledby={`${id}-${group}`}>
							<h3
								id={`${id}-${group}`}
								mix={css({
									margin: "0 0 0.375rem",
									fontSize: "0.75rem",
									fontWeight: "900",
									textTransform: "uppercase",
									color: "var(--hud-muted)",
								})}
							>
								{t(`keys.groups.${group}`)}
							</h3>
							<dl mix={css({ display: "grid", gap: "0.25rem", margin: "0" })}>
								{rows.map((row) => (
									<div
										key={row.label}
										mix={css({
											display: "flex",
											alignItems: "center",
											justifyContent: "space-between",
											gap: "0.75rem",
											fontSize: "0.875rem",
										})}
									>
										<dt>{row.label}</dt>
										<dd mix={css({ margin: "0", display: "flex", gap: "0.25rem" })}>
											{row.keys.map((key) => (
												<Keyboard key={key}>{key}</Keyboard>
											))}
										</dd>
									</div>
								))}
							</dl>
						</section>
					))}
				</div>
			</dialog>
		);
	};
}
