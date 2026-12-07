/**
 * The languages Notes ships its native labels in: menus, Settings, the widget, the Services
 * entry, the Shortcut and the permission prompts. Each label in the config is a key of the
 * app's own messages, which the build resolves into every language and macOS picks from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { localize } from "@sdxc/desktop/config";

import en from "~/resources/locales/en";
import es from "~/resources/locales/es";

export default localize("en", { en, es });
