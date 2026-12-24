/**
 * Public entry point of the wiki: the data a source answers, the errors it may return and the contracts
 * an app's tags, themes and document are written against.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export { createAddresses } from "./addresses.js";
export { SpoilerToggle } from "./article/spoiler-setting.js";
export { WikiContentError, WikiSourceError, WikiThemeError } from "./errors.js";
export { WIKI_SCRIPT_HASH, WikiScript } from "./script/wiki-script.js";
export { files, readPages } from "./source/files.js";
export { fromPages } from "./source/from-pages.js";
export { parsePage } from "./source/parse-page.js";
export { markdownTable, textFiller } from "./source/text-filler.js";
export { defineTheme } from "./theme/index.js";
export { Wiki } from "./wiki.js";

export type { Addresses, AddressesOptions } from "./addresses.js";
export type {
	NavBox,
	Theme,
	ThemeSettings,
	WikiDocument,
	WikiLicense,
	WikiOptions,
	WikiTag,
} from "./contracts.js";
export type { WikiRouter } from "./routes/map.js";
export type { FilesOptions, WikiFiles } from "./source/files.js";
export type { FromPagesOptions, LoadedPages } from "./source/from-pages.js";
export type { PageAddress } from "./source/parse-page.js";
export type { TextFillerOptions } from "./source/text-filler.js";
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
	ThemeFactory,
} from "./theme/index.js";
export type {
	CategorySummary,
	Infobox,
	InfoboxGroup,
	InfoboxImage,
	InfoboxRow,
	List,
	ListOptions,
	Page,
	PageSummary,
	SearchHit,
	SourceResult,
	WikiSource,
} from "./types.js";
