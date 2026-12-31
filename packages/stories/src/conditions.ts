/**
 * What a reader's device and settings are like while a story's picture is taken: how tall the
 * window is, how large the text, and what the system asks pages for. The command line fills them in
 * and the browser that takes the picture simulates them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** What the reader's device and settings are like. */
export interface Conditions {
	/** Height of the window in CSS pixels, and the least a picture is tall. */
	height: number;
	/** Picture pixels per CSS pixel. */
	scale: number;
	/** Percentage of the browser's default text size. */
	textSize: number;
	/** A finger is the only pointer, and nothing hovers. */
	touch: boolean;
	moreContrast: boolean;
	reducedTransparency: boolean;
	forcedColors: boolean;
	/** The page as its print styles draw it. */
	print: boolean;
	/** Cell size in CSS pixels of the grid drawn over the page; absent for none. */
	grid?: number;
}

/** A computer with a mouse and nothing asked of its pages. */
export const DEFAULT_CONDITIONS: Readonly<Conditions> = {
	height: 800,
	scale: 1,
	textSize: 100,
	touch: false,
	moreContrast: false,
	reducedTransparency: false,
	forcedColors: false,
	print: false,
};

/** What sets these conditions apart from the usual ones, for the names of their pictures. */
export function describeConditions(conditions: Conditions): string[] {
	let { height, scale, textSize, grid, ...is } = conditions;
	return [
		height !== DEFAULT_CONDITIONS.height && `${height}-tall`,
		scale !== DEFAULT_CONDITIONS.scale && `${scale}x`,
		textSize !== DEFAULT_CONDITIONS.textSize && `text-${textSize}`,
		is.touch && "touch",
		is.moreContrast && "more-contrast",
		is.reducedTransparency && "reduced-transparency",
		is.forcedColors && "forced-colors",
		is.print && "print",
		grid !== undefined && `grid-${grid}`,
	].filter((part) => part !== false);
}
