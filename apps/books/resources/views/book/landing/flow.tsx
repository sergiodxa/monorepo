/**
 * The flow the book teaches, played as one sign-in message by message between the browser, the app
 * and the server, with the chapter's own code lines, beside what the flow guarantees.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { KeyRoundIcon, MonitorIcon, ServerIcon } from "@sdxc/icons";
import { FeatureBand, LandingHeader, SequenceDiagram } from "@sdxc/ui/landing";

import type { BookCopy } from "~/resources/content/books";

/** The glyph over each party of the flow, in the order the copy names them. */
const ACTOR_ICONS = [
	<MonitorIcon size={14} aria-hidden="true" />,
	<ServerIcon size={14} aria-hidden="true" />,
	<KeyRoundIcon size={14} aria-hidden="true" />,
];

namespace Flow {
	export interface Props {
		copy: BookCopy["flow"];
	}
}

/**
 * Renders the band, with a button that pauses the sign-in.
 *
 * @param handle Runtime handle carrying the flow's diagram and guarantees.
 * @returns The render function producing the band.
 */
export default function Flow(handle: Handle<Flow.Props>) {
	return () => {
		let { diagram, ...flow } = handle.props.copy;
		return (
			<FeatureBand id="flow" layout="split" lean="media" ruled>
				<FeatureBand.Copy>
					<LandingHeader>
						<LandingHeader.Eyebrow>How it works</LandingHeader.Eyebrow>
						<LandingHeader.Title>{flow.title}</LandingHeader.Title>
						{flow.description ? (
							<LandingHeader.Description>{flow.description}</LandingHeader.Description>
						) : null}
					</LandingHeader>
					<ul>
						{flow.guarantees.map((line) => (
							<li>{line}</li>
						))}
					</ul>
				</FeatureBand.Copy>
				<FeatureBand.Media>
					<SequenceDiagram
						aria-label={diagram.label}
						pauseLabel="Pause the sign-in"
						actors={diagram.actors.map((name, index) => ({ name, icon: ACTOR_ICONS[index] }))}
						messages={diagram.messages}
					>
						<SequenceDiagram.Outcome>{diagram.outcome}</SequenceDiagram.Outcome>
						<SequenceDiagram.Footnote>{diagram.footnote}</SequenceDiagram.Footnote>
					</SequenceDiagram>
				</FeatureBand.Media>
			</FeatureBand>
		);
	};
}
