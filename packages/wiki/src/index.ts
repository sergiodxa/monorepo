/**
 * Public entry point of the wiki: the data a source answers, the errors it may return and the contracts
 * an app's tags, themes and document are written against.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export { createAddresses } from "./addresses.js";
export { WikiContentError, WikiSourceError, WikiThemeError } from "./errors.js";

export type { Addresses, AddressesOptions } from "./addresses.js";
export type { Theme, ThemeSettings, WikiDocument, WikiOptions, WikiTag } from "./contracts.js";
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
