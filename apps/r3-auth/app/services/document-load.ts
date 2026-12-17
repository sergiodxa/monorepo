/**
 * Pages the browser has to load whole. A page reached without a reload keeps the security policy
 * of the page before it, so one that needs more than most, such as the sign-in page, would have
 * its provider's form and its check for bots blocked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The header such a page is sent with, which only the browser's runtime reads. */
const DOCUMENT_LOAD_HEADER = "x-document-load";

/** The headers of a page that has to be loaded whole. */
export const DOCUMENT_LOAD: Record<string, string> = { [DOCUMENT_LOAD_HEADER]: "required" };

/** Whether the page the runtime just fetched has to be loaded whole instead of put in place. */
export function needsDocumentLoad(response: Response): boolean {
	return response.headers.has(DOCUMENT_LOAD_HEADER);
}
