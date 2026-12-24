/**
 * The way into theming: the function an app builds its theme with, what draws a screen, and the styles
 * the document needs beside it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export { renderScreen } from "./render-screen.js";
export { stylesheet } from "./stylesheet.js";
export { theme } from "./theme.js";

export type {
	TemplateContents,
	TemplateElement,
	TemplateLanguage,
	TemplatePage,
	TemplateVariables,
	TemplateWiki,
} from "./template-data.js";
