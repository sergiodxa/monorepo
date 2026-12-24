/**
 * Writes an app's own numbers, names and tables into the texts of its pages, where they ask for them between
 * double braces. A text says what a number means and the app says what it is, so changing the app is enough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** What texts may ask for. A path such as `prices.house` reaches into nested objects. */
export interface TextFillerOptions {
	/** The numbers, reached by path. */
	numbers: object;
	/** Texts such as the names of things, by language and then by path. */
	names?: Readonly<Record<string, object>>;
	/** Markdown worked out for a language, usually with {@link markdownTable}. */
	tables?: Readonly<Record<string, (language: string) => string>>;
	/** Ways of writing a number besides {@link FORMATS}, which one of the same name replaces. */
	formats?: Readonly<Record<string, (value: number, language: string) => string>>;
}

/** `{{path}}`, or a format before the path: `{{percent path}}`. */
const PLACEHOLDER = /\{\{(?:(?<format>\w+) )?(?<path>[\w.-]+)\}\}/gu;

/** Code of any length of fence, which shows what it holds. */
const CODE = /(`+)[\s\S]*?\1/gu;

/** A number with at most two decimals, as the language writes it. */
function written(value: number, language: string): string {
	return new Intl.NumberFormat(language, { maximumFractionDigits: 2 }).format(value);
}

/** The formats every wiki has. */
const FORMATS: Readonly<Record<string, (value: number, language: string) => string>> = {
	/** A share: 0.2 is 20%. */
	percent: (value, language) => `${written(value * 100, language)}%`,
	/** What a multiplier takes away: 0.75 is 25%. */
	loss: (value, language) => `${written((1 - value) * 100, language)}%`,
	/** What a multiplier adds: 1.2 is 20%. */
	gain: (value, language) => `${written((value - 1) * 100, language)}%`,
};

/** The ways of writing a name: as it is, or with its first letter as the sentence needs it. */
const NAME_FORMATS: Readonly<Record<string, (name: string) => string>> = {
	name: (name) => name,
	lower: (name) => name.charAt(0).toLowerCase() + name.slice(1),
	upper: (name) => name.charAt(0).toUpperCase() + name.slice(1),
};

/** What a path leads to, or `undefined` where it leaves the object. */
function valueAt(from: unknown, path: string): unknown {
	return path.split(".").reduce<unknown>((value, name) => {
		if (typeof value !== "object" || value === null || !Object.hasOwn(value, name)) return;
		return (value as Record<string, unknown>)[name];
	}, from);
}

/**
 * Texts ask with `{{path}}` for a number, `{{percent path}}`, `{{loss path}}` or `{{gain path}}` for one
 * written as a percentage, `{{name path}}`, `{{lower path}}` or `{{upper path}}` for a name, and `{{table id}}`
 * for a table. What nothing answers stays as it was written, and the wiki's checker reports it.
 *
 * @param options - What texts may ask for
 * @returns The function that fills a text in, which `files` takes as `fill`
 * @example textFiller({ numbers: { house: { people: 6 } } })("Holds {{house.people}}.", "en")
 */
export function textFiller({
	formats,
	names = {},
	numbers,
	tables = {},
}: TextFillerOptions): (text: string, language: string) => string {
	let known = new Map(Object.entries({ ...FORMATS, ...formats }));
	let made = new Map(Object.entries(tables));

	/** What a placeholder stands for, or `undefined` when nothing answers it. */
	function answer(format: string | undefined, path: string, language: string): string | undefined {
		if (format === "table") return made.get(path)?.(language);
		if (format !== undefined && Object.hasOwn(NAME_FORMATS, format)) {
			let name = valueAt(names[language], path);
			return typeof name === "string" ? NAME_FORMATS[format]!(name) : undefined;
		}
		let value = valueAt(numbers, path);
		if (typeof value !== "number") return;
		return format === undefined ? written(value, language) : known.get(format)?.(value, language);
	}

	return (text, language) =>
		text.replace(PLACEHOLDER, (asked, format: string | undefined, path: string) => {
			return answer(format, path, language) ?? asked;
		});
}

/**
 * @param text - A text already filled in
 * @returns The placeholders nothing answered, those shown as code left out
 */
export function unfilled(text: string): string[] {
	return Array.from(text.replace(CODE, "").matchAll(PLACEHOLDER), ([placeholder]) => placeholder);
}

/**
 * A Markdown table, empty when it has no rows so a text can always place it. Cells are Markdown, so they may
 * hold links; a `|` in one is escaped.
 *
 * @param columns - The heading of each column
 * @param rows - The cells of each row, in the order of the columns
 */
export function markdownTable(
	columns: readonly string[],
	rows: readonly (readonly string[])[],
): string {
	if (rows.length === 0) return "";
	let line = (cells: readonly string[]) =>
		`| ${cells.map((cell) => cell.replaceAll(/(?<!\\)\|/gu, String.raw`\|`)).join(" | ")} |`;
	return [line(columns), line(columns.map(() => "---")), ...rows.map(line)].join("\n");
}
