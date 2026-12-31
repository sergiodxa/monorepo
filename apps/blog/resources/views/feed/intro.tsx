/**
 * The home page's opening: who the author is, and the feeds that follow everything published
 * here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mf } from "@sdxc/microformats/ui";
import { fg } from "@sdxc/u/color";
import { m, maxIs, mbs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Heading, Link } from "@sdxc/ui";

import routes from "~/routes/web";

/** Who the author is, and the feeds that follow everything published here. */
export function Intro() {
	return () => (
		<>
			<Heading level={1} mix={[mf("p-name"), m(0), text("4xl")]}>
				Sergio Xalambrí
			</Heading>
			<p mix={[m(0), fg("neutral"), maxIs("60ch"), text("lg")]}>
				Web Developer from Buenos Aires with 10+ years of experience. I work at
				<strong> Daffy</strong> and maintain several open-source libraries around React Router and
				OAuth2.
			</p>
			<p mix={[m(0), mbs(1), fg("neutral"), text("lg")]}>
				Subscribe to my content using <Link href={routes.rss.feed.href()}>RSS</Link>,{" "}
				<Link href={routes.atom.feed.href()}>Atom</Link>, or{" "}
				<Link href={routes.jsonFeed.feed.href()}>JSON Feed</Link>.
			</p>
		</>
	);
}
