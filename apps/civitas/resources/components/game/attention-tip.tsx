/**
 * The plain line beside a map marker, shown on hover or tap: each thing wrong there, most serious
 * first, with its colour and how many buildings share it, so a marker never needs decoding.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { AttentionMarker } from "./attention";
import type { Viewport } from "./camera";
import type { Locale } from "./language";

import { CAUSE_COLORS } from "./attention";
import { hudSurface } from "./hud";

/** The tip's width, which keeps it on screen beside a marker near the right edge. */
const TIP_WIDTH = 240;

/**
 * Lists what the marker says, beside it and kept inside `viewport`. Announced politely, so a
 * screen reader hears it once, as it appears.
 */
export function AttentionTip(
	handle: Handle<{ marker: AttentionMarker; locale: Locale; viewport: Viewport }>,
) {
	return () => {
		let { locale, marker, viewport } = handle.props;
		let { t } = locale;
		let gap = 14;
		let left = marker.x + marker.radius + gap;
		if (left + TIP_WIDTH > viewport.width - gap) left = Math.max(gap, marker.x - gap - TIP_WIDTH);
		let top = Math.max(gap, marker.y - marker.radius);
		return (
			<aside
				data-attention-tip
				aria-live="polite"
				aria-label={t("attention.label")}
				style={{ left: `${left}px`, top: `${top}px` }}
				mix={[
					hudSurface(),
					css({
						position: "absolute",
						zIndex: "3",
						inlineSize: `${TIP_WIDTH}px`,
						padding: "0.5rem 0.75rem",
						borderRadius: "12px",
						fontSize: "0.8125rem",
						pointerEvents: "none",
					}),
				]}
			>
				<ul
					mix={css({
						margin: "0",
						padding: "0",
						listStyle: "none",
						display: "grid",
						gap: "0.25rem",
					})}
				>
					{marker.causes.map((cause) => {
						let count = marker.counts[cause] ?? 0;
						return (
							<li
								key={cause}
								data-cause={cause}
								mix={css({ display: "flex", alignItems: "baseline", gap: "0.5rem" })}
							>
								<span
									aria-hidden="true"
									style={{ background: CAUSE_COLORS[cause] }}
									mix={css({
										flexShrink: "0",
										inlineSize: "0.625rem",
										blockSize: "0.625rem",
										borderRadius: "50%",
										alignSelf: "center",
									})}
								/>
								<span mix={css({ fontWeight: "700" })}>{t(`attention.${cause}`)}</span>
								{count > 1 ? (
									<span
										mix={css({
											marginInlineStart: "auto",
											color: "var(--hud-muted)",
											whiteSpace: "nowrap",
										})}
									>
										{t("attention.buildings", { count })}
									</span>
								) : null}
							</li>
						);
					})}
				</ul>
			</aside>
		);
	};
}
