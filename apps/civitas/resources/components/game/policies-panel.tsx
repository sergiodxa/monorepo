/**
 * The side panel's policies: one closed line per mechanism saying what is in force, opening onto
 * its alternative policies, their parameters, and buttons to enact or repeal. Each mechanism is a
 * plain form, so the game reads the choice from its submit event and sends it to the engine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button, Disclosure, Label, NumberField, RadioGroup } from "@sdxc/ui";
import { css, on } from "remix/component";

import type { EnactedPolicy, PolicyDefinition } from "~/app/services/simulation/policies";

import type { Locale } from "./language";
import type { Mechanism } from "./policy";

import {
	inForceLine,
	mechanismName,
	mechanisms,
	parameterLabel,
	parameterScale,
	parameterUnit,
	policyDescription,
	policyName,
} from "./policy";

/** Every mechanism the player's government can set, with what it has in force for each. */
export function PoliciesPanel(
	handle: Handle<{
		policies: Partial<Record<string, EnactedPolicy>>;
		/** The pending bill's line for each mechanism a bill would change, by mechanism. */
		pending: Readonly<Record<string, string>>;
		locale: Locale;
	}>,
) {
	return () => (
		<section mix={css({ display: "grid", gap: "0.375rem" })}>
			<h2 mix={css({ fontSize: "0.875rem", margin: "0" })}>
				{handle.props.locale.t("policies.title")}
			</h2>
			<Disclosure.Group>
				{mechanisms().map((mechanism) => (
					<MechanismForm
						key={mechanism.key}
						mechanism={mechanism}
						enacted={handle.props.policies[mechanism.key]}
						pending={handle.props.pending[mechanism.key]}
						locale={handle.props.locale}
					/>
				))}
			</Disclosure.Group>
		</section>
	);
}

/**
 * One mechanism: its alternatives, the picked one's parameters, and the enact and repeal
 * buttons. The picked policy starts as the one in force.
 */
function MechanismForm(
	handle: Handle<{
		mechanism: Mechanism;
		enacted: EnactedPolicy | undefined;
		pending: string | undefined;
		locale: Locale;
	}>,
) {
	let picked: string | null = null;

	/** Shows the parameters of the policy the player just picked. */
	function pick(event: Event) {
		let target = event.target as HTMLInputElement;
		if (target.name !== "policy") return;
		picked = target.value;
		void handle.update();
	}

	return () => {
		let { mechanism, enacted, pending, locale } = handle.props;
		let chosen = picked ?? enacted?.policy ?? mechanism.policies[0]?.id;
		return (
			<Disclosure>
				<Disclosure.Trigger>
					<span mix={css({ display: "grid", gap: "0.125rem" })}>
						<strong>{mechanismName(locale, mechanism.key)}</strong>
						<span mix={css({ fontSize: "0.8125rem", opacity: "0.8" })}>
							{inForceLine(locale, enacted)}
							{enacted === undefined
								? ""
								: ` · ${locale.t("policies.since", { date: locale.month(enacted.enactedAt) })}`}
						</span>
						{pending === undefined ? null : (
							<span mix={css({ fontSize: "0.8125rem", fontWeight: "700" })}>{pending}</span>
						)}
					</span>
				</Disclosure.Trigger>
				<Disclosure.Panel>
					<form
						mix={[css({ display: "grid", gap: "0.75rem" }), on("change", (event) => pick(event))]}
					>
						<input type="hidden" name="mechanism" value={mechanism.key} />
						<RadioGroup name="policy" aria-label={mechanismName(locale, mechanism.key)}>
							{mechanism.policies.map((policy) => (
								<RadioGroup.Radio
									key={policy.id}
									value={policy.id}
									defaultChecked={policy.id === chosen}
								>
									<span mix={css({ display: "grid", gap: "0.125rem" })}>
										<strong>{policyName(locale, policy.id)}</strong>
										<span mix={css({ fontSize: "0.8125rem", opacity: "0.8" })}>
											{policyDescription(locale, policy.id)}
										</span>
									</span>
								</RadioGroup.Radio>
							))}
						</RadioGroup>
						{mechanism.policies
							.filter((policy) => policy.id === chosen)
							.map((policy) => (
								<Parameters
									key={policy.id}
									policy={policy}
									values={enacted?.policy === policy.id ? enacted.parameters : undefined}
									locale={locale}
								/>
							))}
						<div mix={css({ display: "flex", gap: "0.5rem" })}>
							<Button type="submit" size="sm" name="intent" value="enact">
								{enacted === undefined
									? locale.t("policies.enact")
									: locale.t("policies.enactChanges")}
							</Button>
							{enacted === undefined ? null : (
								<Button type="submit" size="sm" variant="ghost" name="intent" value="repeal">
									{locale.t("policies.repeal")}
								</Button>
							)}
						</div>
					</form>
				</Disclosure.Panel>
			</Disclosure>
		);
	};
}

/**
 * A policy's parameter fields, starting at what is in force or at the catalog's defaults. The
 * fields carry the policy's id, so only the chosen policy's values reach its command.
 */
function Parameters(
	handle: Handle<{
		policy: PolicyDefinition;
		values: Record<string, number> | undefined;
		locale: Locale;
	}>,
) {
	return () => {
		let { policy, values, locale } = handle.props;
		let entries = Object.entries(policy.parameters);
		if (entries.length === 0) return null;
		return (
			<fieldset
				mix={css({ display: "grid", gap: "0.5rem", border: "0", padding: "0", margin: "0" })}
			>
				<legend mix={css({ fontSize: "0.8125rem", marginBlockEnd: "0.25rem" })}>
					{policyName(locale, policy.id)}
				</legend>
				{entries.map(([name, parameter]) => {
					let id = `${policy.id}:${name}`;
					let scale = parameterScale(parameter);
					return (
						<div
							key={name}
							mix={css({
								display: "grid",
								gridTemplateColumns: "minmax(0, 1fr) 7rem auto",
								alignItems: "center",
								gap: "0.5rem",
							})}
						>
							<Label htmlFor={id}>{parameterLabel(locale, name)}</Label>
							<NumberField.Group>
								<NumberField.Input
									id={id}
									name={id}
									required
									min={parameter.min * scale}
									max={parameter.max * scale}
									step="any"
									defaultValue={(values?.[name] ?? parameter.default) * scale}
								/>
							</NumberField.Group>
							<span mix={css({ fontSize: "0.8125rem" })}>{parameterUnit(locale, parameter)}</span>
						</div>
					);
				})}
			</fieldset>
		);
	};
}
