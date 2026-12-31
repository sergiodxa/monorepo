/**
 * Apple's badge in every language the app pages use, and the note that takes its place before
 * release.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { AppStoreBadge } from "~/resources/views/app-pages/app-store-badge";

const LISTING = "https://apps.apple.com/app/example/id1";

export default {
	english: () => <AppStoreBadge href={LISTING} label="Download on the App Store" />,
	spanish: () => (
		<AppStoreBadge href={LISTING} label="Descárgalo en el App Store" language="es-mx" />
	),
	japanese: () => (
		<AppStoreBadge href={LISTING} label="App Storeからダウンロード" language="ja-jp" />
	),
	comingSoon: () => <AppStoreBadge href={null} label="Coming soon to the" />,
} satisfies Stories;
