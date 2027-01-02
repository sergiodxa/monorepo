/**
 * What Rooftree's encryption means for a household, drawn as one key and the devices it opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { KeyRoundIcon, LaptopIcon, LockIcon, SmartphoneIcon, TabletIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { font, tabularNums, text, weight } from "@sdxc/u/typography";
import { FeatureBand, LandingHeader } from "@sdxc/ui/landing";

import { renderNearView } from "~/resources/views/demos/near-view";

/** The devices the privacy band shows on one household key, with their last sync. */
const DEVICES = [
	{ name: "Maya's iPhone", icon: SmartphoneIcon, synced: "0.3 s ago" },
	{ name: "Jonah's Pixel", icon: SmartphoneIcon, synced: "0.4 s ago" },
	{ name: "Kitchen iPad", icon: TabletIcon, synced: "2 s ago" },
	{ name: "Ari's MacBook", icon: LaptopIcon, synced: "1 min ago" },
] as const;

/**
 * The privacy band: what end-to-end encryption means for a household, beside the
 * household key and the devices it unlocks, on an inset inverse panel.
 *
 * @returns The render function producing the band.
 */
export function Privacy() {
	return () => (
		<FeatureBand id="privacy" mix={[renderNearView(380, 780)]} layout="split" tone="inverse" inset>
			<FeatureBand.Copy>
				<LandingHeader>
					<LandingHeader.Eyebrow>Privacy</LandingHeader.Eyebrow>
					<LandingHeader.Title>What happens at home stays there</LandingHeader.Title>
					<LandingHeader.Description>
						Lists, rotas and plans are encrypted on your devices with a key only your household
						holds. <strong>We can't read them, and we never sell a thing.</strong>
					</LandingHeader.Description>
				</LandingHeader>
				<ul>
					<li>End-to-end encrypted on every device</li>
					<li>No ads, no trackers, no data brokers</li>
					<li>Export or delete everything in one tap</li>
				</ul>
			</FeatureBand.Copy>
			<FeatureBand.Media>
				<HouseholdKey />
			</FeatureBand.Media>
		</FeatureBand>
	);
}

/**
 * The privacy band's picture: the household key over the devices it unlocks, each with
 * its last sync, drawn as a raised card in live markup.
 *
 * @returns The render function producing the card.
 */
function HouseholdKey() {
	return () => (
		<div
			mix={[
				vstack({ gap: 4, align: "stretch" }),
				text("sm"),
				raw({
					padding: "1.25rem",
					borderRadius: "1.25rem",
					backgroundColor: "var(--ui-surface-raised)",
					boxShadow: "var(--ui-shadow-stage)",
				}),
			]}
		>
			<div mix={[hstack({ gap: 3, align: "center" })]}>
				<span
					mix={[
						raw({
							display: "inline-grid",
							placeItems: "center",
							inlineSize: "2.5rem",
							blockSize: "2.5rem",
							borderRadius: "0.75rem",
							color: "white",
							backgroundColor: "var(--ui-brand-bg-solid)",
						}),
					]}
				>
					<KeyRoundIcon size={18} />
				</span>
				<span mix={[vstack({ gap: 0, align: "start" }), raw({ flex: "1" })]}>
					<span mix={[weight("semibold"), fg("neutral.emphasis")]}>Ortega household key</span>
					<span mix={[text("xs"), fg("neutral.muted"), font("mono")]}>7F3A 92C1 E04B</span>
				</span>
			</div>
			<ul
				mix={[
					vstack({ gap: 0, align: "stretch" }),
					raw({ listStyle: "none", margin: "0", padding: "0" }),
				]}
			>
				{DEVICES.map((device) => {
					let Icon = device.icon;
					return (
						<li
							key={device.name}
							mix={[
								hstack({ gap: 3, align: "center" }),
								raw({
									paddingBlock: "0.75rem",
									borderBlockStart: "1px solid var(--ui-landing-hairline)",
								}),
							]}
						>
							<span mix={[fg("neutral.muted")]}>
								<Icon size={18} />
							</span>
							<span mix={[raw({ flex: "1" }), fg("neutral.emphasis"), weight("medium")]}>
								{device.name}
							</span>
							<span mix={[text("xs"), fg("neutral.muted"), tabularNums()]}>
								Synced {device.synced}
							</span>
						</li>
					);
				})}
			</ul>
			<p mix={[hstack({ gap: 2, align: "start" }), text("xs"), fg("neutral.muted")]}>
				<span mix={[fg("success"), raw({ paddingBlockStart: "0.125rem" })]}>
					<LockIcon size={12} />
				</span>
				End-to-end encrypted. A new device joins only when someone at home approves it from a phone
				already on the key.
			</p>
		</div>
	);
}
