/**
 * Both packages at their live prices, the flagship first and in ink, then the way for a reader who
 * already owns the smaller one to pay only the difference.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { grid } from "@sdxc/u/layout";
import { Badge, Link, LinkButton } from "@sdxc/ui";
import { CheckList, CheckRow, LandingHeader, PricingBand } from "@sdxc/ui/landing";
import { landingCtaChrome } from "@sdxc/ui/styles";

import type { Book } from "~/config/books";
import type { Product } from "~/config/products";
import type { BookCopy } from "~/resources/content/books";

/** One package's price as the page shows it, already formatted as currency. */
export interface PriceView {
	/** The list price. */
	price: string;
	/** The discounted price, when a launch campaign applies to this package. */
	discounted?: string;
}

/** The price a reader pays: the struck list price beside the campaign's when one applies. */
function Price(handle: Handle<{ price: PriceView }>) {
	return () => {
		let { price } = handle.props;
		if (!price.discounted) return <>{price.price}</>;
		return (
			<span>
				<s mix={[fg("neutral.muted"), raw({ fontSize: "0.6em", marginInlineEnd: "0.25em" })]}>
					{price.price}
				</s>{" "}
				{price.discounted}
			</span>
		);
	};
}

namespace Pricing {
	export interface Props {
		copy: BookCopy["pricing"];
		/** The packages on sale, flagship first. */
		products: Book["packages"];
		/** What the page says about each package. */
		packages: BookCopy["packages"];
		/** Each package's formatted price. */
		prices: Partial<Record<Product, PriceView>>;
		/** The checkout URL for each package. */
		checkout: Partial<Record<Product, string>>;
		/** The upgrade page and the line that offers it, when the book has an upgrade path. */
		upgrade?: { title: string; description: string; href: string };
	}
}

/**
 * Renders the band. A package without copy, a price or a checkout is left out, so nothing on the
 * page is ever offered without its price.
 *
 * @param handle Runtime handle carrying the packages, their prices and their checkouts.
 * @returns The render function producing the band.
 */
export default function Pricing(handle: Handle<Pricing.Props>) {
	return () => {
		let { checkout, copy, packages, prices, products, upgrade } = handle.props;
		let [flagship] = products;

		return (
			<PricingBand id="pricing" ruled columns={2}>
				<LandingHeader>
					<LandingHeader.Eyebrow>Pricing</LandingHeader.Eyebrow>
					<LandingHeader.Title>{copy.title}</LandingHeader.Title>
					<LandingHeader.Description>
						{copy.description}
						{upgrade && (
							<>
								{" "}
								{upgrade.title}{" "}
								<Link href={upgrade.href} color="neutral">
									{upgrade.description}
								</Link>
							</>
						)}
					</LandingHeader.Description>
				</LandingHeader>
				<PricingBand.Plans>
					{products.map((product) => {
						let pkg = packages[product];
						let price = prices[product];
						let href = checkout[product];
						if (!pkg || !price || !href) return null;
						let featured = product === flagship;

						return (
							<PricingBand.Plan featured={featured}>
								<PricingBand.PlanHeader>
									<PricingBand.Name>{pkg.name}</PricingBand.Name>
									{price.discounted ? <Badge color="brand">Launch price</Badge> : null}
								</PricingBand.PlanHeader>
								<PricingBand.Price>
									<Price price={price} />
									<PricingBand.Period>one-time</PricingBand.Period>
								</PricingBand.Price>
								<PricingBand.Description>{pkg.description}</PricingBand.Description>
								<CheckList>
									{pkg.features.map((feature) => (
										<CheckRow>{feature}</CheckRow>
									))}
								</CheckList>
								<PricingBand.Action>
									<div mix={[grid()]}>
										<LinkButton
											href={href}
											color={featured ? "brand" : "neutral"}
											variant={featured ? undefined : "surface"}
											mix={[landingCtaChrome()]}
										>
											{pkg.action}
										</LinkButton>
									</div>
								</PricingBand.Action>
							</PricingBand.Plan>
						);
					})}
				</PricingBand.Plans>
			</PricingBand>
		);
	};
}
