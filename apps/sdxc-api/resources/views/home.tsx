/**
 * Marketing landing for api.sdxc.dev: brand hero pinned to the bottom-left of the first viewport,
 * then x402 charging, MCP setup and the priced catalog. Each section is its own component; this
 * one orders them over the page's wash and grid.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { raw } from "@sdxc/u/general";
import { absolute, flex, flexCol, inset, relative } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { z } from "@sdxc/u/stacking";

import type { Operation } from "~/config/catalog";

import Catalog from "~/resources/views/home/catalog";
import Charging from "~/resources/views/home/charging";
import Footer from "~/resources/views/home/footer";
import Hero from "~/resources/views/home/hero";
import Http from "~/resources/views/home/http";
import Mcp from "~/resources/views/home/mcp";

namespace HomeView {
	export interface Props {
		/** Priced operations from the catalog. */
		operations: readonly Operation[];
	}
}

/**
 * Renders the landing composition: bottom-left hero, charging, MCP, catalog, HTTP.
 */
export default function HomeView(handle: Handle<HomeView.Props>) {
	return () => {
		let { operations } = handle.props;

		return (
			<article mix={[mf("h-entry"), relative(), raw({ isolation: "isolate" }), overflow("clip")]}>
				<div
					aria-hidden="true"
					mix={[
						absolute(),
						inset(0),
						z(-1),
						raw({
							backgroundImage: `
								linear-gradient(var(--apis-grid) 1px, transparent 1px),
								linear-gradient(90deg, var(--apis-grid) 1px, transparent 1px),
								linear-gradient(160deg, var(--apis-paper) 0%, var(--apis-paper-deep) 55%, oklch(0.9 0.03 195) 100%)
							`,
							backgroundSize: "48px 48px, 48px 48px, auto",
							animation: "apis-grid-drift 48s linear infinite",
						}),
					]}
				/>

				<Hero />

				<main
					mix={[
						mf("e-content"),
						flex(),
						flexCol(),
						raw({
							gap: "clamp(3rem, 8vw, 5.5rem)",
							padding: "0 clamp(1.5rem, 4vw, 3rem) clamp(3rem, 8vw, 5rem)",
							maxWidth: "56rem",
						}),
					]}
				>
					<Charging />
					<Mcp />
					<Catalog operations={operations} />
					<Http />
				</main>

				<Footer />
			</article>
		);
	};
}
