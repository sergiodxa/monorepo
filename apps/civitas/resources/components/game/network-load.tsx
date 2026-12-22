/**
 * How each network meets its load, listed in the Networks flyout under the tools that build them:
 * a short block per network, the regional one first, so the player sees where power or water runs
 * short before choosing what to place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Diagnostics } from "~/app/services/simulation/diagnostics";

import type { Locale } from "./language";

import { Facts } from "./facts";
import { networkFigures } from "./figures";
import { FlyoutGroup } from "./hud";

/** The Load group: one block per listed network, and a line counting the smaller ones left out. */
export function NetworkLoad(handle: Handle<{ diagnostics: Diagnostics; locale: Locale }>) {
	return () => {
		let { diagnostics, locale } = handle.props;
		let { networks, more } = networkFigures(locale, diagnostics);
		if (networks.length === 0) return null;
		return (
			<FlyoutGroup art="networks" title={locale.t("figures.title")}>
				<div data-network-load mix={css({ display: "grid", gap: "0.625rem" })}>
					{networks.map((network) => (
						<section key={network.key} data-network={network.key}>
							<h4
								mix={css({
									margin: "0 0 0.125rem",
									fontSize: "0.75rem",
									fontWeight: "800",
									color: "var(--hud-muted)",
								})}
							>
								{network.title}
							</h4>
							<Facts facts={network.facts} />
						</section>
					))}
					{more === 0 ? null : (
						<p mix={css({ margin: "0", fontSize: "0.75rem", color: "var(--hud-muted)" })}>
							{locale.t("figures.more", { count: more })}
						</p>
					)}
				</div>
			</FlyoutGroup>
		);
	};
}
