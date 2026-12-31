/**
 * What an assistant did before it answered: at work with its last step running, finished and
 * folded, and open onto the output of its steps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import { FileTextIcon, GlobeIcon, TerminalIcon } from "@sdxc/icons";

import { CodeBlock } from "../components/code-block.js";

import { Activity } from "./activity.js";

/** The end of the test run the assistant read. */
const TEST_OUTPUT = `FAIL  invoices.test.ts > charges a card once
expected 1 charge, received 2

Tests  1 failed | 41 passed (42)`;

/** The files one step read, listed inside it. */
const FILES_READ = ["app/jobs/charge-invoice.ts", "app/models/invoice.ts", "docs/retries.md"];

/** Everything done to find why an invoice was charged twice, with two steps open. */
function Investigation(handle: Handle<{ open?: boolean }>) {
	return () => (
		<div mix={css({ maxInlineSize: "34rem" })}>
			<Activity open={handle.props.open}>
				<Activity.Summary>Worked for 42s</Activity.Summary>
				<Activity.Note>
					I will run the invoice tests first, then read the job that charges the card.
				</Activity.Note>
				<Activity.Steps>
					<Activity.Step>
						<Activity.StepDetails open>
							<Activity.StepSummary>
								<Activity.StepIcon>
									<TerminalIcon size={16} />
								</Activity.StepIcon>
								Ran the tests
							</Activity.StepSummary>
							<CodeBlock code={TEST_OUTPUT} labels={{ copy: "Copy output", copied: "Copied" }} />
						</Activity.StepDetails>
					</Activity.Step>
					<Activity.Step>
						<Activity.StepDetails open>
							<Activity.StepSummary>
								<Activity.StepIcon>
									<FileTextIcon size={16} />
								</Activity.StepIcon>
								Read 3 files
							</Activity.StepSummary>
							<Activity.Steps boxed>
								{FILES_READ.map((file) => (
									<Activity.Step key={file}>{file}</Activity.Step>
								))}
							</Activity.Steps>
						</Activity.StepDetails>
					</Activity.Step>
					<Activity.Step>
						<Activity.StepIcon>
							<GlobeIcon size={16} />
						</Activity.StepIcon>
						Searched the web for “idempotent card charges”
					</Activity.Step>
				</Activity.Steps>
			</Activity>
			<p mix={css({ margin: 0 })}>
				The retry fires before the first charge settles, so the card is charged twice.
			</p>
		</div>
	);
}

export default {
	working: () => (
		<div aria-busy="true" mix={css({ maxInlineSize: "34rem" })}>
			<Activity open>
				<Activity.Summary>
					<Activity.Busy>Thinking</Activity.Busy>
					<Activity.Done>Worked for 42s</Activity.Done>
				</Activity.Summary>
				<Activity.Steps>
					<Activity.Step>
						<Activity.StepIcon>
							<TerminalIcon size={16} />
						</Activity.StepIcon>
						Ran the tests
					</Activity.Step>
					<Activity.Step running>Reading app/jobs/charge-invoice.ts</Activity.Step>
				</Activity.Steps>
			</Activity>
		</div>
	),
	finished: () => <Investigation />,
	open: () => <Investigation open />,
} satisfies Stories;
