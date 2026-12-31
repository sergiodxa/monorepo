/**
 * Opens a wide `NavigationMenu.Content` in a real browser and counts the columns its grid lays
 * out: two at the panel's full width, one in the narrower panel a phone leaves room for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

import { render } from "@remix-run/component/test";
import { afterEach, describe, expect, test } from "vitest";

import { NavigationMenu } from "./navigation-menu.js";

import "../reset.css";
import "@sdxc/u/theme.css";
import "../theme.css";

afterEach(() => {
	document.body.replaceChildren();
});

/** Mounts `node` in a host `width` pixels wide and returns the host. */
function mount(node: RemixNode, width = 400): HTMLElement {
	let host = document.createElement("div");
	host.style.width = `${width}px`;
	document.body.appendChild(host);
	render(node, { container: host });
	return host;
}

/** Opens a wide panel limited to `limit` and returns the left edge of each of its two columns. */
function columns(limit?: string): number[] {
	let host = mount(
		<NavigationMenu aria-label="Primary">
			<NavigationMenu.List>
				<NavigationMenu.Item>
					<NavigationMenu.Trigger>Products</NavigationMenu.Trigger>
					<NavigationMenu.Content size="wide" style={{ maxInlineSize: limit ?? "none" }}>
						<NavigationMenu.ContentGrid>
							<NavigationMenu.ContentColumn data-column="">Uptime</NavigationMenu.ContentColumn>
							<NavigationMenu.ContentColumn data-column="">Auth</NavigationMenu.ContentColumn>
						</NavigationMenu.ContentGrid>
					</NavigationMenu.Content>
				</NavigationMenu.Item>
			</NavigationMenu.List>
		</NavigationMenu>,
	);
	host.querySelector("button")!.click();
	for (let animation of document.getAnimations()) animation.finish();
	return [...host.querySelectorAll("[data-column]")].map(
		(column) => column.getBoundingClientRect().left,
	);
}

describe("NavigationMenu.ContentGrid", () => {
	test("sets two columns in a wide panel", () => {
		let [first, second] = columns();
		expect(second!).toBeGreaterThan(first! + 150);
	});

	test("stacks in the panel a phone leaves room for", () => {
		let [first, second] = columns("358px");
		expect(second).toBe(first);
	});
});
