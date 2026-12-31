/**
 * The sponsors page's opening: what sponsoring pays for, the monthly way to do it, and the
 * one-off ones for who prefers those.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";
import { fg } from "@sdxc/u/color";
import { basis, flexWrap, gap, grid, grow, hstack, shrink } from "@sdxc/u/layout";
import { m, maxIs, minIs, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { Card, Heading, Link, LinkButton } from "@sdxc/ui";

import { PROFILE } from "~/config/profile";

/** The amounts a one-off PayPal tip is offered at, in US dollars. */
const TIP_AMOUNTS = [5, 10, 20];

/** Why sponsoring matters, the monthly way to do it, and the one-off ones. */
export function Pitch() {
	return () => (
		<>
			<header mix={[grid(), gap(4)]}>
				<Heading level={1} mix={[text("3xl")]}>
					Sponsors
				</Heading>
				<p mix={[m(0), maxIs("60ch"), text("lg"), fg("neutral")]}>
					I write the articles and tutorials here and maintain open-source libraries around React
					Router, Remix and OAuth2, these days alongside AI coding agents. Sponsoring pays for the
					hours and the tokens that work takes, and keeps all of it free to read and use.
				</p>
			</header>

			<Card
				color="brand"
				mix={[p(4), hstack({ gap: 3, align: "center", justify: "between" }), flexWrap("wrap")]}
			>
				<div mix={[minIs(0), grow(1), shrink(1), basis("30rem")]}>
					<p mix={[m(0), fg("brand.emphasis"), text("base"), weight("bold")]}>
						Become a monthly sponsor
					</p>
					<p mix={[m(0), fg("brand"), text("base")]}>
						GitHub Sponsors takes any monthly amount, and every one of them adds up.
					</p>
				</div>
				<LinkButton
					href={PROFILE.github.sponsor}
					color="brand"
					size="lg"
					mix={[shrink(0), weight("bold")]}
				>
					Sponsor me on GitHub
				</LinkButton>
			</Card>

			<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
				Rather give once? Send{" "}
				{TIP_AMOUNTS.map((amount, index) => {
					let separator = iife(() => {
						if (index === 0) return "";
						if (index === TIP_AMOUNTS.length - 1) return " or ";
						return ", ";
					});
					return (
						<>
							{separator}
							<Link href={`${PROFILE.paypal.profile}/${amount}USD`}>${amount}</Link>
						</>
					);
				})}{" "}
				through PayPal, or any amount on <Link href={PROFILE.kofi.profile}>Ko-fi</Link>.
			</p>
		</>
	);
}
