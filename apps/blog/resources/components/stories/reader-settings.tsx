/**
 * The "Aa" menu on a chapter page: text size, line spacing and typeface, how speech, letters
 * and newspapers are set,
 * and one switch that turns every special style off. Choices live in this browser and are written onto
 * `<html>` as data attributes, which the stories stylesheet reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { clientEntry, on } from "remix/component";

/** Every setting, each with its choices in the order the menu lists them: plainest first. */
const SETTINGS = {
	size: ["s", "m", "l", "xl"],
	spacing: ["tight", "normal", "loose"],
	face: ["book", "legible"],
	speakers: ["off", "colors", "names", "both"],
	letters: ["plain", "hand"],
	papers: ["plain", "print"],
} as const;

/** A setting's name. */
type Setting = keyof typeof SETTINGS;

/** The reader's choices. */
type Choices = { [K in Setting]: (typeof SETTINGS)[K][number] };

/** The labels each choice shows in the menu. */
const LABELS: { [K in Setting]: { legend: string; choices: Record<Choices[K], string> } } = {
	size: { legend: "Text size", choices: { s: "Small", m: "Medium", l: "Large", xl: "Larger" } },
	spacing: {
		legend: "Line spacing",
		choices: { tight: "Compact", normal: "Normal", loose: "Airy" },
	},
	face: { legend: "Typeface", choices: { book: "Book", legible: "Hyperlegible" } },
	speakers: {
		legend: "Speakers",
		choices: { off: "Off", colors: "Colors", names: "Names", both: "Both" },
	},
	letters: { legend: "Letters and notes", choices: { hand: "Handwriting", plain: "Book text" } },
	papers: { legend: "Newspapers", choices: { print: "Newsprint", plain: "Book text" } },
};

/** The `localStorage` key the choices are kept under. */
const STORAGE_KEY = "stories:reading";

/**
 * The version written with the choices. In version 2 "names" meant names with colors, which is
 * now "both"; versions before it saved the old speaker default on every visit, so their speaker
 * choice reads as unset.
 */
const SETTINGS_VERSION = 3;

/** The defaults: every style on, speakers named and colored. */
const DEFAULTS: Choices = {
	size: "m",
	spacing: "normal",
	face: "book",
	speakers: "both",
	letters: "hand",
	papers: "print",
};

/** The size of the "A" each text size shows in the menu, so the choice previews itself. */
const SIZE_GLYPHS: Record<Choices["size"], string> = {
	s: "13px",
	m: "15px",
	l: "18px",
	xl: "21px",
};

/** The stored choices, with any unknown or missing value at its default. */
function readChoices(): Choices {
	let stored: Record<string, unknown> = {};
	try {
		let parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
		if (parsed !== null && typeof parsed === "object") stored = parsed as Record<string, unknown>;
	} catch {
		stored = {};
	}
	if (stored.version === 2 && stored.speakers === "names") stored.speakers = "both";
	else if (stored.version !== 2 && stored.version !== SETTINGS_VERSION) delete stored.speakers;
	let choices = { ...DEFAULTS };
	for (let setting of Object.keys(SETTINGS) as Array<Setting>) {
		let value = stored[setting];
		if ((SETTINGS[setting] as ReadonlyArray<unknown>).includes(value))
			Object.assign(choices, { [setting]: value });
	}
	return choices;
}

/** Writes the choices onto `<html>` and keeps them for the next page. */
function apply(choices: Choices): void {
	for (let setting of Object.keys(SETTINGS) as Array<Setting>)
		document.documentElement.dataset[setting] = choices[setting];
	localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...choices, version: SETTINGS_VERSION }));
}

/** The menu: a button that opens a popover of radio groups. */
export const ReaderSettings = clientEntry(import.meta.url, function ReaderSettings(handle: Handle) {
	let choices: Choices = { ...DEFAULTS };

	handle.queueTask(() => {
		choices = readChoices();
		apply(choices);
		void handle.update();
	});

	/** Sets one choice. */
	function choose<K extends Setting>(setting: K, value: Choices[K]) {
		choices = { ...choices, [setting]: value };
		apply(choices);
		void handle.update();
	}

	/** Whether every special style is off, which the plain reading switch shows. */
	function isPlain() {
		return choices.speakers === "off" && choices.letters === "plain" && choices.papers === "plain";
	}

	/** Turns every style off, or back on, keeping the reader's size, spacing and typeface. */
	function setPlain(plain: boolean) {
		choices = plain
			? { ...choices, speakers: "off", letters: "plain", papers: "plain" }
			: { ...DEFAULTS, size: choices.size, spacing: choices.spacing, face: choices.face };
		apply(choices);
		void handle.update();
	}

	return () => (
		<div class="reader-settings">
			<button
				type="button"
				class="aa"
				popovertarget="reader-settings"
				aria-label="Reading settings"
			>
				Aa
			</button>
			<div id="reader-settings" popover="auto" class="settings-panel">
				{(Object.keys(SETTINGS) as Array<Setting>).map((setting) => (
					<fieldset class="setting">
						<legend>{LABELS[setting].legend}</legend>
						<div class={setting === "size" ? "segments sizes" : "segments"}>
							{SETTINGS[setting].map((value) => {
								let label = (LABELS[setting].choices as Record<string, string>)[value]!;
								return (
									<label>
										<input
											type="radio"
											name={setting}
											value={value}
											aria-label={setting === "size" ? label : undefined}
											checked={choices[setting] === value}
											mix={[on("change", () => choose(setting, value as Choices[typeof setting]))]}
										/>
										{setting === "size" ? (
											<span
												aria-hidden="true"
												style={`font-size: ${SIZE_GLYPHS[value as Choices["size"]]}`}
											>
												A
											</span>
										) : (
											<span>{label}</span>
										)}
									</label>
								);
							})}
						</div>
					</fieldset>
				))}
				<label class="plain">
					<span>
						Plain reading
						<small>Set the story like any book</small>
					</span>
					<input
						type="checkbox"
						role="switch"
						aria-checked={isPlain()}
						checked={isPlain()}
						mix={[on("change", (event) => setPlain(event.currentTarget.checked))]}
					/>
				</label>
			</div>
		</div>
	);
});
