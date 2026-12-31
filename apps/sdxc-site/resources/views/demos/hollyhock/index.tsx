/**
 * The `/showcase/hollyhock/demo` landing: Hollyhock Bakery, an invented corner bakery, built from
 * `@sdxc/ui` landing patterns in a warm, homely register: terracotta and butter, a shop-sign
 * serif, gingham and scallops drawn in CSS, and every picture an SVG drawn in code.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";
import { HeadingScope } from "@sdxc/ui";

import type { DemoLanding } from "~/resources/views/demos";

import DemoMiniature from "~/resources/components/demo-miniature";
import DemoTheme from "~/resources/components/demo-theme";
import { Closing } from "~/resources/views/demos/hollyhock/closing";
import { GettingIn } from "~/resources/views/demos/hollyhock/getting-in";
import { Hero } from "~/resources/views/demos/hollyhock/hero";
import { Hours } from "~/resources/views/demos/hollyhock/hours-band";
import { Menu } from "~/resources/views/demos/hollyhock/menu";
import { Neighbours } from "~/resources/views/demos/hollyhock/neighbours";
import { Order } from "~/resources/views/demos/hollyhock/order";
import { Questions } from "~/resources/views/demos/hollyhock/questions";
import { SiteFooter, SiteHeader } from "~/resources/views/demos/hollyhock/site-chrome";
import { Specials } from "~/resources/views/demos/hollyhock/specials";
import { HOLLYHOCK_THEME } from "~/resources/views/demos/hollyhock/theme";
import HollyhockThumbnail from "~/resources/views/demos/hollyhock/thumbnail";
import { Visit } from "~/resources/views/demos/hollyhock/visit";

/** The whole page, so the instant it was asked for reaches every band that reads the clock. */
function HollyhockPage(handle: Handle<{ now: Date }>) {
	return () => {
		let { now } = handle.props;
		return (
			<DemoTheme {...HOLLYHOCK_THEME}>
				<SiteHeader />
				<main mix={[when("& [id]", raw({ scrollMarginBlockStart: "5.5rem" }))]}>
					<HeadingScope>
						<Hero now={now} />
						<Specials now={now} />
						<Menu />
						<Hours now={now} />
						<Order now={now} />
						<Visit />
						<GettingIn />
						<Neighbours />
						<Questions />
						<Closing />
					</HeadingScope>
				</main>
				<SiteFooter />
			</DemoTheme>
		);
	};
}

/** What `/showcase/hollyhock/demo` serves: Hollyhock's head metadata and its whole page. */
export default {
	title: "Hollyhock Bakery — warm bread on Alder Street",
	kind: "Local business landing",
	tagline: "A neighbourhood bakery with hours that know the time.",
	artDirection: "Terracotta and butter, gingham and scallops, drawn by hand in code.",
	description:
		"Hollyhock Bakery on Alder Street: today's bake, the menu and prices, opening hours that know the time, pickup orders, directions, step-free access and parking.",
	thumbnail: () => (
		<DemoMiniature {...HOLLYHOCK_THEME}>
			<HollyhockThumbnail />
		</DemoMiniature>
	),
	render: () => <HollyhockPage now={new Date()} />,
} satisfies DemoLanding;
