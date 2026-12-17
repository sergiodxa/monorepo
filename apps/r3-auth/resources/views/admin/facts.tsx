/**
 * A record's stored facts as label and value rows inside a settings card, with the value's
 * copy control where an administrator takes it somewhere else and a named empty value where
 * nothing is stored.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { flexWrap, hstack } from "@sdxc/u/layout";
import { mi, minIs, pb, pi } from "@sdxc/u/size";
import { PropertyList } from "@sdxc/ui";

import { CodeValue } from "~/resources/components/code-value";
import CopyButton from "~/resources/components/copy-button";

/** Frames the rows; put it directly inside a `SettingsSection.Card`. */
export default function Facts(handle: Handle<{ children: RemixNode }>) {
	return () => (
		<div mix={[pi(4), pb(2)]}>
			<PropertyList mix={[raw({ "--ui-property-list-label-width": "12rem" })]}>
				{handle.props.children}
			</PropertyList>
		</div>
	);
}

namespace Fact {
	export interface Props {
		label: string;
		/** The stored value, several of them on a line each, or `null` for `empty` to stand in. */
		value: string | string[] | null;
		/** Said in place of a missing value. */
		empty?: string;
		/** Sets an id or an address in mono. */
		mono?: boolean;
		/** Offers the value to the clipboard. */
		copy?: { label: string; copied: string };
		/** Anything after the value, such as a badge qualifying it. */
		children?: RemixNode;
	}
}

/** One fact; a long id or address breaks anywhere, so it stays inside a phone's width. */
export function Fact(handle: Handle<Fact.Props>) {
	return () => {
		let { label, value, empty, mono, copy, children } = handle.props;

		return (
			<PropertyList.Item>
				<PropertyList.Label>{label}</PropertyList.Label>
				<PropertyList.Value>
					{value === null ? (
						<PropertyList.Empty>{empty}</PropertyList.Empty>
					) : (
						<div mix={[hstack({ gap: 2, align: "center" }), flexWrap("wrap")]}>
							<div mix={[minIs(0), raw({ overflowWrap: "anywhere" })]}>
								{(typeof value === "string" ? [value] : value).map((line) => (
									<div key={line}>{mono ? <CodeValue>{line}</CodeValue> : line}</div>
								))}
							</div>
							{copy && typeof value === "string" && (
								<span mix={[mi(-1), raw({ display: "inline-flex", marginBlock: "-0.5rem" })]}>
									<CopyButton value={value} label={copy.label} copiedLabel={copy.copied} />
								</span>
							)}
							{children}
						</div>
					)}
				</PropertyList.Value>
			</PropertyList.Item>
		);
	};
}
