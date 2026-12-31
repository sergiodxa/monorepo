/**
 * Holds the sign-in button to the width of the place it is put in, so it lines up with the
 * links beside it where a phone stacks them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { LinkButton } from "@sdxc/ui";
import { LandingHeader, LandingHero } from "@sdxc/ui/landing";
import { render } from "remix/component/test";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";

import { SignIn } from "~/resources/layouts/marketing";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

test("makes the sign-in as wide as the link stacked under it on a phone", async () => {
	await page.viewport(375, 812);
	mounted = render(
		<LandingHero>
			<LandingHero.Header>
				<LandingHeader.Actions>
					<SignIn label="Sign in to start reading" />
					<LinkButton href="/" size="lg">
						Compare plans
					</LinkButton>
				</LandingHeader.Actions>
			</LandingHero.Header>
		</LandingHero>,
	);
	let button = mounted.container.querySelector("button");
	let link = mounted.container.querySelector("a");

	expect(button?.offsetWidth).toBeGreaterThan(300);
	expect(button?.offsetWidth).toBe(link?.offsetWidth);
});
