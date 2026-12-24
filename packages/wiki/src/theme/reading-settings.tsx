/**
 * How a reader likes to read: light, dark or the device's colors, and standard or wide pages. Pages are
 * cached once for everyone, so the choice stays in the browser: a script in the document's head puts it
 * on the root before the page is painted, and the styles follow it from there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";

import type { WikiTranslate } from "../localization/index.js";

/**
 * Set on `<html>` once the script runs, which is when the settings show. It holds `system`, `light` or
 * `dark`, or nothing for a reader who has not chosen, whose page keeps the colors its app gives it.
 */
export const COLORS_ATTRIBUTE = "data-wiki-colors";

/** Set on `<html>` to `wide`, or to `standard` or nothing for pages as the theme makes them. */
export const WIDTH_ATTRIBUTE = "data-wiki-width";

/** The `localStorage` key of the colors. */
export const COLORS_STORAGE_KEY = "sdxc-wiki-colors";

/** The `localStorage` key of the width. */
export const WIDTH_STORAGE_KEY = "sdxc-wiki-width";

/** The popover, which the button opens and the script brings up to date as it opens. */
const PANEL_ID = "wiki-reading-settings";

/** What each group offers, named as its messages are. */
const CHOICES = {
	colors: ["system", "light", "dark"],
	width: ["standard", "wide"],
} as const;

/**
 * Its part of the script every page runs. A page that takes its scheme from the `dark` or `system` class
 * of `@sdxc/ui` has the class changed too, since its components read the class instead of `color-scheme`.
 */
export const READING_SOURCE = `(() => {
	let root = document.documentElement;
	if (root.hasAttribute("${COLORS_ATTRIBUTE}")) return;

	let settings = {
		"wiki-colors": { key: "${COLORS_STORAGE_KEY}", values: ${JSON.stringify(CHOICES.colors)} },
		"wiki-width": { key: "${WIDTH_STORAGE_KEY}", values: ${JSON.stringify(CHOICES.width)} },
	};
	let classes = ["dark", "system"].filter((name) => root.classList.contains(name));

	function apply(name, value) {
		let chosen = settings[name].values.includes(value) ? value : "";
		root.setAttribute("data-" + name, chosen);
		if (name !== "wiki-colors" || classes.length === 0) return;
		root.classList.remove("dark", "system");
		if (chosen !== "light") root.classList.add(...(chosen ? [chosen] : classes));
	}

	function current(name) {
		let chosen = root.getAttribute("data-" + name);
		if (chosen || name === "wiki-width") return chosen || "standard";
		let scheme = getComputedStyle(root).colorScheme;
		return scheme === "light" || scheme === "dark" ? scheme : "system";
	}

	function mark() {
		for (let input of document.querySelectorAll("#${PANEL_ID} input")) {
			input.checked = input.value === current(input.name);
		}
	}

	document.addEventListener("beforetoggle", (event) => {
		if (event.target.id === "${PANEL_ID}") mark();
	}, true);

	document.addEventListener("change", (event) => {
		let input = event.target;
		if (!(input instanceof Element) || !input.matches("#${PANEL_ID} input")) return;
		apply(input.name, input.value);
		try {
			localStorage.setItem(settings[input.name].key, input.value);
		} catch {}
	});

	addEventListener("storage", (event) => {
		for (let name in settings) {
			if (event.key === settings[name].key || event.key === null) apply(name, event.newValue);
		}
		mark();
	});

	for (let name in settings) {
		let saved = null;
		try {
			saved = localStorage.getItem(settings[name].key);
		} catch {}
		apply(name, saved);
	}
})();`;

/** Types of {@link ReadingSettings}. */
export namespace ReadingSettings {
	/** The messages of the interface. */
	export interface Props {
		translate: WikiTranslate;
	}
}

/**
 * The button and the popover it opens, which is native, so it closes with Escape or a press outside.
 * Both appear once `WikiScript` runs, so a reader without script never meets settings that do nothing.
 */
export function ReadingSettings(handle: Handle<ReadingSettings.Props>) {
	return () => {
		let { translate } = handle.props;
		return (
			<>
				<button type="button" class="wiki-reading" popovertarget={PANEL_ID}>
					<span>{translate("reading.label")}</span>
				</button>
				<div
					class="wiki-settings"
					id={PANEL_ID}
					popover="auto"
					role="group"
					aria-label={translate("reading.label")}
				>
					<fieldset>
						<legend>{translate("reading.theme")}</legend>
						{CHOICES.colors.map((value) => (
							<Choice
								key={value}
								name="wiki-colors"
								value={value}
								label={translate(`reading.${value}`)}
							/>
						))}
					</fieldset>
					<fieldset class="wiki-settings-width">
						<legend>{translate("reading.width")}</legend>
						{CHOICES.width.map((value) => (
							<Choice
								key={value}
								name="wiki-width"
								value={value}
								label={translate(`reading.${value}`)}
							/>
						))}
					</fieldset>
				</div>
			</>
		);
	};
}

/** One option of a group. The script checks the one in use, whatever a browser restores on a reload. */
function Choice(handle: Handle<{ name: string; value: string; label: string }>) {
	return () => {
		let { label, name, value } = handle.props;
		return (
			<label class={`wiki-choice wiki-choice-${value}`}>
				<input type="radio" name={name} value={value} autoComplete="off" />
				<span>{label}</span>
			</label>
		);
	};
}
