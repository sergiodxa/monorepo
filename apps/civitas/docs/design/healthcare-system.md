# Healthcare System and Healthcare Infrastructure

## Purpose

This document specifies a configurable healthcare model for the city and country simulator, based on the previously discussed reform vision: universal public insurance, privately operated providers, complementary private insurance, financial protection, and a geographically distributed healthcare system integrated with medical education.

It is a proposed policy configuration for the game, not a description of existing healthcare law or an assertion that these policies automatically yield superior real-world outcomes. Financial amounts, administrative responsibilities, provider rules, care standards, and financing conditions must be configurable.

The system should connect population health, insurance, health workforce supply, geographic access, facility capacity, education, building infrastructure, and public finance.

## 1. Universal entitlement

Every eligible citizen should be covered by the public healthcare system from conception.

For simulation purposes, represent coverage during pregnancy through maternal and prenatal care and associated prenatal entitlement, then continue coverage after birth. Simulate this at a cohort level rather than creating an individual entity for every pregnancy or child.

The general policy objective is that nobody is excluded from essential healthcare because of lack of private insurance or an inability to pay upfront.

The public plan defines covered benefits, eligibility, tariffs, and service-specific reimbursement amounts. Eligibility rules for residents, visitors, international patients, and emergency care are separate configurable decisions that were not completely settled in the original discussion.

## 2. Private provision and public financing

The preferred model has privately owned or operated healthcare providers, with the government acting as the universal public insurer, regulator, purchaser, and planner.

All licensed healthcare providers must accept public insurance under this policy. This includes independent practitioners, clinics, hospitals, and specialized facilities. Private insurance is supplementary, not a substitute for participation in the universal public system.

Private providers may compete on:

- Geographic accessibility.
- Quality and specialization.
- Waiting times and capacity.
- Amenities and services.
- Price and contractual arrangements.
- Reputation and outcomes.

Participation also entails quality and safety standards, transparent billing, appropriate accreditation, and reporting requirements.

The government may subsidize providers where normal private investment would be insufficient, especially small towns, remote areas, underserved districts, and services with high fixed costs or strategic importance.

Support mechanisms may include availability payments, operating subsidies, guaranteed service contracts, and contributions toward construction or equipment. Subsidies should purchase meaningful availability, not guarantee profitability regardless of performance.

The simulation should support other ownership and insurance configurations for comparison, without hardcoding them into the engine. The private-provider/public-insurer model is the preferred scenario.

## 3. Public and private insurance coordination

Public insurance remains available even when a citizen has private insurance.

The private plan is the **primary payer** when both plans apply. It pays the eligible claim first, and public insurance covers the remaining eligible amount up to its configured benefit limit. This reduces the pressure on public funding without excluding privately insured patients from the universal plan.

The public plan can assign different reimbursement limits to:

- Consultations.
- Diagnostics.
- Medicines.
- Procedures.
- Hospital bed-days.
- Surgery.
- Intensive care.
- Rehabilitation.
- Other covered services.

Example previously discussed: the public benefit for a hospital night could be 1,000 currency units. This is purely a configurable game parameter, not a proposed universal price or a real tariff.

A possible simplified claim calculation, under the preferred policy:

1. Determine the allowed charge and eligibility under the plans and applicable regulations.
2. Compute the private insurer's eligible payment first.
3. Subtract the private payment from the charge.
4. Pay the eligible remainder from public insurance, capped by the applicable benefit limit.
5. Identify any remaining balance owed under the established rules.

Illustrative scenarios for a 1,000 public benefit limit:

| Allowed charge | Private payment | Public benefit payment | Remaining balance |
| -------------: | --------------: | ---------------------: | ----------------: |
|            800 |               0 |                    800 |                 0 |
|          1,500 |               0 |                  1,000 |               500 |
|          1,500 |             700 |                    800 |                 0 |
|          1,500 |             300 |                  1,000 |               200 |
|          1,500 |           1,500 |                      0 |                 0 |

These examples assume the full charge is eligible, the private payment shown is already calculated, the public cap applies to the remaining charge, and there are no additional contractual adjustments. The actual treatment of deductibles, non-covered services, negotiated prices, and exceptional benefits remains configurable.

A claim must never result in duplicate reimbursement above the applicable charge.

## 4. Financial protection and recoverable balances

A patient may choose a provider whose price exceeds the amount covered by public and private insurance. The difference may remain the patient's obligation under the chosen policy.

The central principle is that inability to pay an uncovered balance immediately should not force an eligible person into financial ruin or prevent necessary care.

In the proposed model:

- The state can settle the remaining eligible debt with the provider on the patient's behalf.
- The patient repays the state over time through an affordable installment plan, according to policy.
- The standard insurance benefit and the recoverable advance are distinct accounting transactions.
- If the state pays an additional 500 to settle a patient's remaining balance, record the amount as a publicly financed advance and, where recoverable, a receivable rather than silently treating it as a second ordinary benefit.
- The provider receives its valid payment without waiting for the patient's entire repayment schedule.
- The public budget bears the immediate cash outflow and any eventual defaults, write-offs, subsidies, or administrative costs.

The installment period, affordability threshold, collection limits, interest or no-interest treatment, forgiveness rules, and protections for vulnerable patients were not fully specified. Keep them configurable and expose the effect of alternatives on access, household financial distress, public finance, and provider incentives.

Model emergency and time-sensitive care separately from optional amenities or elective upgrades. Billing and repayment rules should not create an unintended mechanism that denies necessary care.

## 5. Healthcare provider hierarchy

Healthcare should be a network of differentiated facilities with referral and transfer relationships, not merely a collection of hospitals that all deliver the same service.

### Level 1: Independent medical practice

A small practitioner office or small practice embedded within a neighborhood.

Typical activities:

- General or specialist consultations appropriate to licensed staff.
- Routine follow-up.
- Basic assessment and referral.

Characteristics: small footprint, low fixed cost relative to a hospital, limited hours depending on staff, no assumed inpatient or major surgical capacity.

### Level 2: Medical post or small primary care facility

A small facility for remote locations, small towns, or underserved neighborhoods.

Typical capabilities:

- Primary care and essential preventive services.
- Basic first aid and stabilization as appropriate to licensed staffing and equipment.
- Basic diagnostics or medication dispensing where equipped.
- Referral and coordination with higher-level facilities.

Public support may make these facilities viable in low-density areas.

### Level 3: Medical center or outpatient clinic

A larger multi-practitioner facility with multiple specialties and potentially laboratory, imaging, outpatient treatment, or minor procedure capabilities.

It can absorb demand that would otherwise be routed unnecessarily to hospitals. Opening a clinic requires staff, equipment, utilities, medical supplies, and actual service demand.

### Level 4: General hospital

A city-scale facility offering inpatient care and a range of emergency, medical, surgical, diagnostic, and other capabilities appropriate to staffing and accreditation.

Possible modules:

- Emergency department.
- Inpatient wards.
- Diagnostic imaging and laboratory.
- Operating theaters.
- Pharmacy and logistics.
- Outpatient consultations.
- Maternity and other specialty services.
- Support, maintenance, and administrative facilities.

### Level 5: Regional or referral hospital

A larger multi-specialty hospital serving several towns or municipalities, potentially with higher-complexity surgery, intensive care, complex diagnostics, and regional specialty services.

Its catchment should cross administrative boundaries. Capacity, travel time, referral demand, transport, and workforce determine whether it is effective.

### Level 6: Major medical complex

A multi-building healthcare campus with several specialist hospitals, shared services, teaching and research capacity, and potentially national or international referral functions.

A medical complex may add specialized buildings over time rather than replacing the entire hospital when it reaches capacity.

Not every level must exist in each municipality. Facility capabilities, not the level name, determine which patients can be treated.

## 6. Medical campus architecture

Healthcare buildings should be treated as functional civic architecture with the broader architectural principles in the buildings document.

Design for:

- Clear public entrances and pedestrian accessibility.
- Safe emergency and patient-transfer access.
- Connections to public transport.
- Convenient patient and visitor navigation.
- Privacy and accessible circulation.
- Appropriate separation of incompatible patient, visitor, staff, logistics, and waste flows.
- Utility reliability, climate control, ventilation, sanitation, and maintenance.
- Space for waiting areas and family support.
- Gardens, daylight, and appropriate comfortable communal spaces where feasible.
- Emergency power, backup communications, and service redundancy.
- Expandability without requiring a complete shutdown of the institution.

Do not assume the visual appearance of a hospital proves clinical quality or service capability. The engine should track actual capacities and service dependencies. Detailed healthcare engineering standards would be a later domain-specific feature and require expert validation for real-world application.

## 7. Composable hospitals

A hospital is an institution which may occupy multiple physically separate buildings and modules.

Examples:

- Consultation building.
- Inpatient ward or bed tower.
- Surgery building.
- Emergency department.
- Imaging center.
- Laboratory.
- Rehabilitation center.
- Pharmacy, kitchen, laundry, supplies, and technical support.
- Medical education building.
- Research center.

Each has a footprint, cost, resource demand, equipment, staffing requirement, and service capacity.

Connections and common institution membership must be explicit. Shared kitchens, utilities, staff, laboratories, roads, and infrastructure may provide efficiencies but can also become bottlenecks.

An additional ward cannot operate at full capacity if there are insufficient nurses, doctors, diagnostics, or utility capacity. Additional operating theaters require personnel, equipment, recovery capacity, supplies, and maintenance.

Allow the player or a private provider to expand an existing hospital while preserving its identity, history, catchment, licensing, and contracts.

## 8. Teaching hospitals and medical education

Teaching hospitals are a central part of the preferred educational and healthcare reform.

Rather than treating conventional universities as the only place to train doctors, integrate professional medical education with a functioning healthcare institution. Teaching hospitals may contain formal classrooms, simulation laboratories, learning spaces, medical research facilities, and supervised clinical environments.

A teaching hospital is not merely a university-shaped cosmetic upgrade. It produces both healthcare services and training capacity.

The proposed learning pathway:

1. **Secondary school:** a biology and science-oriented specialization provides foundational knowledge, including age-appropriate understanding of the human body and scientific methods. Students are not qualified to practice medicine at this stage.
2. **Medical fundamentals:** students enter an accredited medical training program within a teaching hospital or affiliated teaching institution; learn scientific foundations through classroom and laboratory work.
3. **Simulation and observation:** students practice appropriate skills in simulated environments and observe clinical care when appropriate.
4. **Supervised clinical rotations:** students participate in approved consultations, procedures, and patient care under qualified supervision, progressively acquiring competence.
5. **Internship or supervised clinical training:** structured practical experience with defined responsibilities.
6. **National certification/licensing:** verify competencies before independent practice.
7. **Residency and specialization:** hospitals offer supervised specialist training, subject to accredited capacity and workforce demand.

Exact stage durations, admissions requirements, specialty programs, degrees, licensing processes, and scientific research arrangements remain configurable.

Practicing doctors may teach, but teaching consumes staff time and requires preparation, qualification, classrooms, training capacity, and compensation. A large hospital cannot train unlimited students without affecting patient care.

Clinical participation requires supervision, appropriate qualification, patient consent and privacy protections, safe learning conditions, and clear limits on student responsibility. Students must not substitute automatically for licensed workers.

Teaching hospitals can collaborate with nearby hospitals, clinics, laboratories, and research institutions through training agreements and regional referral networks.

## 9. Health workforce and service capacity

Model the workforce as aggregate labor pools with qualifications and location:

- General practitioners.
- Medical specialists.
- Nurses.
- Medical technicians.
- Pharmacists and laboratory staff.
- Paramedical and emergency transport staff.
- Allied healthcare professionals.
- Administrative, maintenance, facilities, and support staff.
- Medical trainees and staff with teaching responsibilities.

Demand depends on population size, age, baseline health, epidemiological conditions, access, and other simulation parameters. A hospital's effective service capacity is constrained by staffing, available equipment, supplies, supporting services, and scheduling.

Possible future metrics:

- Consultations per period.
- Diagnostic throughput.
- Operations per period.
- Staffed hospital beds and occupancy.
- Intensive care capacity, where relevant.
- Emergency response and transfer time.
- Waiting lists and referral completion.
- Equipment availability.
- Training seats, completion, and newly qualified professionals.

Avoid modeling precise outcomes for individual medical decisions. Use population-scale simplified health-service models and distinguish nominal capacity from staffed, reachable, usable capacity.

## 10. Regional access and planning

When a new city is founded, it may initially rely on an independent practice, small medical post, or regional facility in a neighboring city.

As demand increases, providers may expand, establish new clinics, or construct hospitals. The government can intervene using subsidies, planning, infrastructure, and public insurance contracts.

Account for:

- Travel distance and realistic access by available transport.
- Ambulance and emergency transfer networks.
- Rural and urban service demand.
- Primary care availability and referral patterns.
- Service overlap and regional specialization.
- Education and specialist workforce pipelines.
- Imported supplies, electricity, water, Internet, and emergency resilience.

A major hospital may serve multiple municipalities and provinces. Costs and funding arrangements can follow patients' insurance entitlements and negotiated intergovernmental agreements.

Use demand and capacity rather than a circular influence radius as the sole measure of access.

## 11. Simulation outcomes and policy experiments

Expose measurable outcomes for comparison:

- Share of population covered by public/private insurance.
- Geographic access, waiting time, unmet service demand, and utilization.
- Health expenditure by public benefit payments, recoverable advances, subsidies, private insurer payments, and household spending.
- Provider sustainability and availability in underserved regions.
- Household financial hardship, outstanding balances, repayment and default.
- Staffing shortages and facility utilization.
- Training, certification, and specialist workforce supply.
- Aggregate health indicators and preventable service gaps, with explicit assumptions and model limitations.

Compare alternative settings rather than assume the preferred policy always wins: different public tariffs, private-plan coordination rules, subsidies, training capacity, geographic access policies, and repayment protections.

Initial implementation should only require basic population-driven healthcare demand, facility capacities, accessibility, provider operating costs, and simple public coverage. Add detailed insurance claims, private priority, recoverable balances, hospital modules, medical education, and workforce progress incrementally.

This is a game design document, not a substitute for clinical guidelines, healthcare actuarial analysis, real financial advice, or local legal standards.
