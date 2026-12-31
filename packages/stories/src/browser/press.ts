/**
 * Presses the controls a story marks, once its islands work, so a story can open on a menu, a
 * popover or a dialog that only shows after a press.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Marks the control to press: on the control itself when empty, or around a control the component
 * renders on its own, with the selector that finds it.
 */
const PRESS_ATTRIBUTE = "data-story-press";

/**
 * Presses every marked control in document order, so one may open what holds the next. A selector
 * that finds nothing warns in the console, since the story then looks like one left unopened.
 */
export function pressMarked(): void {
	for (let marked of document.querySelectorAll<HTMLElement>(`[${PRESS_ATTRIBUTE}]`)) {
		let selector = marked.getAttribute(PRESS_ATTRIBUTE);
		let control = selector ? marked.querySelector<HTMLElement>(selector) : marked;
		if (control) control.click();
		else console.warn(`${PRESS_ATTRIBUTE}="${selector}" found nothing to press inside`, marked);
	}
}
