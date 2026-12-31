/**
 * The pair of actions of a hero, the small pair of a page header, and the pair that stacks at full
 * width on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { ArrowRightIcon } from "@sdxc/icons";

import { landingCtaChrome } from "../styles/index.js";

import { Button } from "./button.js";
import { CtaGroup } from "./cta-group.js";
import { LinkButton } from "./link-button.js";

export default {
	hero: () => (
		<CtaGroup>
			<Button color="brand" mix={landingCtaChrome()}>
				Start monitoring free
				<ArrowRightIcon />
			</Button>
			<LinkButton href="/pricing" variant="surface" mix={landingCtaChrome()}>
				Compare plans
			</LinkButton>
		</CtaGroup>
	),
	small: () => (
		<CtaGroup size="sm">
			<LinkButton href="/login" variant="ghost" color="neutral">
				Sign in
			</LinkButton>
			<LinkButton href="/signup" color="brand">
				Start free
			</LinkButton>
		</CtaGroup>
	),
	stackedOnAPhone: () => (
		<div mix={css({ containerType: "inline-size" })}>
			<CtaGroup stack="phone">
				<Button color="brand" mix={landingCtaChrome()}>
					Create a status page
				</Button>
				<LinkButton href="/status" variant="surface" mix={landingCtaChrome()}>
					See an example
				</LinkButton>
			</CtaGroup>
		</div>
	),
} satisfies Stories;
