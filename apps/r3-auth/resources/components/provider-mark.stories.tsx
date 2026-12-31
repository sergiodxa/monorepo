/**
 * The mark of an account at another service: GitHub's own, and the link any other provider gets.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import ProviderMark from "~/resources/components/provider-mark";

export default {
	github: () => <ProviderMark provider="github" size={32} />,
	other: () => <ProviderMark provider="gitlab" size={32} />,
} satisfies Stories;
