/**
 * The way into theming: the function a shared theme is defined with and what draws a screen with one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export { renderScreen } from "./render-screen.js";
export { stylesheet } from "./stylesheet.js";
export { defineTheme } from "./theme.js";

export type {
	TemplateCategory,
	TemplateContents,
	TemplateElement,
	TemplateEntry,
	TemplateFact,
	TemplateGroup,
	TemplateImage,
	TemplateLanguage,
	TemplateLink,
	TemplateList,
	TemplatePage,
	TemplateSibling,
	TemplateSiblings,
	TemplateVariables,
	TemplateWiki,
} from "./template-data.js";
export type { ThemeFactory } from "./theme.js";
