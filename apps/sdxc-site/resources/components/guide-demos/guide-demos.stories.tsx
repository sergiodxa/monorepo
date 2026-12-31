/**
 * The live demos guides frame, each at a page's width: the bands of the landing-page guide and the
 * café novel, through the same objects the guides read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import cafe from "~/resources/components/guide-demos/first-novel/cafe";
import faq from "~/resources/components/guide-demos/landing-pages/faq";
import features from "~/resources/components/guide-demos/landing-pages/features";
import landing from "~/resources/components/guide-demos/landing-pages/landing";
import pricingTeaser from "~/resources/components/guide-demos/landing-pages/pricing-teaser";
import proof from "~/resources/components/guide-demos/landing-pages/proof";

export default {
	cafeNovel: () => <div style={{ inlineSize: "100%" }}>{cafe.render()}</div>,
	landingWhole: () => <div style={{ inlineSize: "100%" }}>{landing.render()}</div>,
	landingFeatures: () => <div style={{ inlineSize: "100%" }}>{features.render()}</div>,
	landingProof: () => <div style={{ inlineSize: "100%" }}>{proof.render()}</div>,
	landingPricing: () => <div style={{ inlineSize: "100%" }}>{pricingTeaser.render()}</div>,
	landingFaq: () => <div style={{ inlineSize: "100%" }}>{faq.render()}</div>,
} satisfies Stories;
