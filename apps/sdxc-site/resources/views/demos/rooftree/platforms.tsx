/**
 * Every device Rooftree runs on and the numbers behind it, for the household where nobody carries
 * the same phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { GlobeIcon, LaptopIcon, MonitorIcon, SmartphoneIcon, WatchIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { combine, raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { text, weight } from "@sdxc/u/typography";
import { IconWell, LandingHeader, LandingSection, StatStrip } from "@sdxc/ui/landing";

import { renderNearView } from "~/resources/views/demos/near-view";

/** Every place Rooftree runs, with the one thing it does best there. */
const PLATFORMS = [
	{ name: "iPhone & iPad", icon: SmartphoneIcon, detail: "Lock-screen list" },
	{ name: "Android", icon: SmartphoneIcon, detail: "Widgets and tiles" },
	{ name: "Apple Watch", icon: WatchIcon, detail: "Tick off at the till" },
	{ name: "Mac", icon: LaptopIcon, detail: "Plan the week" },
	{ name: "Windows", icon: MonitorIcon, detail: "Family PC calendar" },
	{ name: "Web", icon: GlobeIcon, detail: "Any browser" },
] as const;

/**
 * The platforms band: a centered header over six rounded platform tiles and the figures
 * behind them, so a household with mixed phones sees at a glance nobody is left out.
 *
 * @returns The render function producing the band.
 */
export function Platforms() {
	return () => (
		<LandingSection id="platforms" align="center" mix={[renderNearView(595, 990)]}>
			<LandingHeader layout="center">
				<LandingHeader.Eyebrow>Everywhere you are</LandingHeader.Eyebrow>
				<LandingHeader.Title>Mixed phones, one household</LandingHeader.Title>
				<LandingHeader.Description>
					iPhone and Android in one family is the usual case.{" "}
					<strong>Every device gets every feature.</strong>
				</LandingHeader.Description>
			</LandingHeader>
			<div mix={[vstack({ gap: 12, align: "stretch" }), raw({ inlineSize: "100%" })]}>
				<ul
					mix={[
						combine([
							raw({
								display: "grid",
								gap: "1rem",
								gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
								margin: "0",
								padding: "0",
								listStyle: "none",
								inlineSize: "100%",
							}),
							at("md", raw({ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" })),
							at("xl", raw({ gridTemplateColumns: "repeat(6, minmax(0, 1fr))" })),
						]),
					]}
				>
					{PLATFORMS.map((platform) => {
						let Icon = platform.icon;
						return (
							<li
								key={platform.name}
								mix={[
									vstack({ gap: 3, align: "center" }),
									raw({
										paddingBlock: "1.75rem",
										paddingInline: "1rem",
										textAlign: "center",
										borderRadius: "var(--ui-landing-radius-surface, 1.5rem)",
										backgroundColor: "var(--ui-surface-raised)",
										boxShadow: "var(--ui-shadow-surface)",
									}),
								]}
							>
								<IconWell tone="brand">
									<Icon />
								</IconWell>
								<span mix={[vstack({ gap: 0.5, align: "center" })]}>
									<span mix={[text("sm"), weight("semibold"), fg("neutral.emphasis")]}>
										{platform.name}
									</span>
									<span mix={[text("xs"), fg("neutral.muted")]}>{platform.detail}</span>
								</span>
							</li>
						);
					})}
				</ul>
				<StatStrip align="center" size="display">
					<StatStrip.Item>
						<StatStrip.Figure>4.9</StatStrip.Figure>
						<StatStrip.Label>App Store rating</StatStrip.Label>
					</StatStrip.Item>
					<StatStrip.Item>
						<StatStrip.Figure>1.2M</StatStrip.Figure>
						<StatStrip.Label>Households sharing a list</StatStrip.Label>
					</StatStrip.Item>
					<StatStrip.Item>
						<StatStrip.Figure>38M</StatStrip.Figure>
						<StatStrip.Label>Items ticked off last month</StatStrip.Label>
					</StatStrip.Item>
					<StatStrip.Item>
						<StatStrip.Figure>0.4s</StatStrip.Figure>
						<StatStrip.Label>Median sync between phones</StatStrip.Label>
					</StatStrip.Item>
				</StatStrip>
			</div>
		</LandingSection>
	);
}
