# Compounding Intelligence

An experienced compliance officer remembers where an application is likely to fail, which evidence resolves a recurring question, and when a familiar pattern has changed. An institution should retain enough of that experience for the next officer to use it.

That requires structured records of what happened, under which rules, with what evidence, and with what result. A searchable history can direct attention to difficult cases and give proposed rule changes an inspectable basis. Its value lies in the decisions it helps people make over time.

## Experience needs a record

The [Observation Corpus](https://research.momentum.inc/papers/observation-corpus.html) describes a design for retaining evidence from institutional operations. Company formations, payments, governance decisions, licensing events, and disputes each contribute observations. The records support retrieval, comparison, and investigation.

Suppose applications to form a company keep failing the same identity check. The officer needs the case files to see which documents were missing and which rule applied. Where an applicant succeeded on a second attempt, what evidence satisfied the check? A new officer can ask for that evidence at the outset and apply the rule to the new case.

The record must distinguish an attempted operation from one that committed. In the proposed design, the application software has a single route for writing to the database. On that route, the state change, the event and the observation commit in one transaction or all three roll back. A refusal can itself be a committed decision. If the transaction rolls back, the attempt needs a separate record. Direct changes to the database that bypass the application need their own controls and reconciliation.

The permanent event history and the learning relay serve different purposes. The history preserves the record. The relay delivers observations for processing and can discard consumed entries under its retention policy. Losing a temporary learning queue and losing institutional evidence are different failures.

Historical context also needs more than an event date. A later correction can change the assessment of an earlier act while leaving the original decision record intact. [Lex, §4.9](https://research.momentum.inc/papers/lex.html#revocation-and-temporal-tagging) distinguishes the evidence and rules used then, a legal assessment using a selected evidence view, and permission for a current act. Learning from cases requires preserving those distinctions. Otherwise a later fact can make an earlier decision appear unreasonable on evidence its maker never possessed.

## More observations have different kinds of value

If the first thousand applications pass and the next fails, the pass rate falls by less than a tenth of a percentage point. The last file may be the most instructive of the 1,001. The hypothesis behind “compounding intelligence” is that under stable conditions the average value of another comparable case diminishes as the record grows. Section 1 of the research edition of *Compounding Intelligence* suggests a logarithmic curve for volume and a square-root curve for jurisdictional diversity. Neither curve is an empirical fit.

A hundred thousand observations from one jurisdiction may describe its routine operations well. Ten thousand observations across ten jurisdictions may reveal a wider range of patterns while providing less precision about each jurisdiction. An even split gives a thousand observations per jurisdiction. How many suffice depends on the sampling method and the precision required.

Jurisdictions also share institutions, legal traditions, and operating practices. Ten jurisdictions need not supply ten independent bodies of evidence. A useful comparison must account for that overlap.

A statutory amendment or a change in supervisory practice can make recent observations particularly informative. More cases under the old regime cannot substitute for observing the new one. This is one reason to retain dates, rule histories, and changes in how cases are classified.

Misfiled documents, missed deadlines and the exercise of judgement in an individual case can all limit prediction. More evidence can improve an estimate while leaving uncertainty about the next case. The practical question is whether the record helps an officer find relevant evidence or identify a change soon enough to act.

## A recurring pattern directs attention

A reusable pattern needs a defined population: an operation type, a jurisdiction, and an entity class. Section 4 of the research edition requires a minimum number of local observations for that population. The system looks for a compliance check with a very high or very low pass rate. That rate must hold steady across parts of the observation period. A pattern confined to one month may reflect a temporary event rather than a reliable expectation.

Once the count and stability tests pass, the system certifies the pattern locally as a “precedent”. Evidence from another institution can broaden a pattern's support, provided the cases and rules are comparable. Only summaries shared through the voluntary federation can raise a precedent's confidence grade. Each partner deployment counts once if its summary shows the same stable pattern for that check and population. The number of participating institutions belongs in the evidence description. It should not substitute for examining their independence or the quality of their records.

Classification changes can create a false appearance of change. Suppose forty of fifty applications for a new licence pass, along with all fifty renewals. Reporting new applications separately gives a pass rate of 80% against 90% overall. No outcome has changed. The record must retain that reclassification, and comparisons must use a consistent partition.

A precedent of this kind is evidence about earlier outcomes. Binding precedent and adopted law derive their force from the relevant legal system. In this design, a pattern can support an amendment. The competent authority must adopt the amendment before it can take effect.

Anomaly detection asks when an established pattern changes. An exponentially weighted moving average can give the latest result one fifth of the weight and the previous average four fifths. A sustained failure-rate increase warrants investigation. A sudden increase in evaluation time can indicate a failing service, a new requirement, or a delay in approvals. Two domains failing together may have acquired a common cause.

For example, a pass rate falling from 95% to 40% over two weeks would merit attention in a sufficiently observed, comparable population. It would not identify the cause. An alert triggered by a smaller fall can give earlier warning at the cost of more false alarms. An alert system that repeatedly consumes attention on harmless changes can reduce the attention available for consequential ones.

## Learning can propose a rule change

If the identity checks failed because the registry no longer issues a required document, the officer has grounds to propose an amendment. The institution with amendment authority decides whether to adopt it, and later observations help assess its consequences.

The proposed architecture keeps encoded rule inputs separate from evaluation logic. For fixed rules, recorded attestations, and configuration, the evaluator produces a deterministic result. Learning can propose an input change without silently changing the function that evaluates a case. Different rules can give the same verdict. To reproduce the evaluation, the institution must preserve the evaluation function, the rule it applied and every other input it used.

A bad rule change still affects people. In this design, once the error comes to light, reversing the change requires a further proposal, review and adoption. An applicant may have received a refusal in the meantime. Whether that refusal stands depends on the terms of the amendment and the rules governing review.

A replay can examine a proposal before adoption. It counts the cases in which the proposed rule would change a check's result, permission to act or eligibility. The replay applies both rules to the facts recorded at the time, with the original evaluation function and configuration. With two qualifying documents on file, raising the minimum from two to three turns a pass into a failure. If the applicant later supplies a third, counting it in the replay hides that change. If the outcome turns on a fact the institution never recorded, the file alone cannot settle it.

Replay holds behaviour fixed. It cannot show how parties would restructure their conduct in response to the new rule. An applicant might have supplied a document the old rule never required.

## Learn across borders with the evidence attached

An institution can compare its experience with another while retaining control of its records and decisions. The design keeps raw observations local and permits voluntary sharing of summaries under a release policy. A useful summary identifies the population, period and rules in force and gives a range for the number of observations.

A change outside the institution's control may support a quasi-experimental comparison. Suppose one jurisdiction drops the document requirement and its neighbour keeps it. The officer starts with refusal rates from before applicants or officials began to respond. From the change in the first jurisdiction's rate, the officer subtracts the change in its neighbour's. The difference estimates the amendment's effect if the neighbour was unaffected and the rates would otherwise have moved in parallel.

Institutions choose whether to take part, so the median among participants can misrepresent the wider population. A small group may provide too little information to estimate dispersion. If the same error adds five percentage points to every pass rate, the median rises by five points too. Each rate is as far from the median as before. Agreement can conceal a common failure.

The recipient also sees a summary rather than all the underlying evidence. It may therefore be unable to detect an inflated evidence grade. The recipient can discount older findings, weaker evidence or experience under a different legal tradition. The weights are a matter of judgement.

Under the proposal, an unusual departure from the experience of comparable peers warrants internal investigation. A finding that survives an external change can support a proposed amendment. A claim about its expected effect requires a deliberate test with measured outcomes and a design that isolates the effect of the rule. Any such claim must retain the study's population, assumptions, and uncertainty. Foreign experience can inform the receiving institution while the power to amend its rules remains local.

## Audit what receives attention

A system can influence governed entities before any rule changes. Its rankings help determine which cases receive investigation. An operator who understands the ranking may bury a chosen item by making other items appear more urgent, while every individual signal remains accurate.

A test of each signal's accuracy can miss the change in the order of review. The complete stream must remain available for independent queries, including items that receive a low rank. The ranking also needs tests against an informed adversary trying to move a chosen item below the point of review.

The audit must distinguish the fraction of operations flagged, the fraction of flags that were wrong, and the fraction of actual violations missed. Equal flag rates can coexist with different error rates for small firms, new entities, or institutions operating under different legal traditions.

Within each group, count each operation once under the same rule, however many alerts it raised. The violation rate is the fraction in breach. Let *w* be the fraction of flagged operations that complied and *m* the fraction of violations missed. With reliable labels, at least one flag and at least one violation, we can count the share of operations correctly flagged in two ways.

$$
\text{flag rate}\,(1-w)
=\text{violation rate}\,(1-m).
$$

Suppose two groups with different violation rates have the same flag rate and the same false-flag rate *w*. The left side is then the same for both. If it is positive, the group with the higher violation rate must have the higher missed-violation rate *m*. If it is zero, the system misses every violation in both groups. Choosing a fairness criterion requires stating which errors matter and how they are measured.

The labels are often harder to obtain than the formula. A flag count is observable. An investigation that fails to confirm a violation may remain unresolved rather than establish a false flag. An audit confined to flagged cases can miss most violations even if every flag is correct. A later sanctions listing may justify review of an earlier clearance, but the applicable rule and effective time determine its significance.

A peer institution's refusal can supply evidence about a case the local institution cleared. Before treating the refusal as evidence of a local error, the officer must compare the rules, evidence, relevant times and terms of recognition. A stricter foreign rule may explain the difference. Independent corroboration can strengthen the label, and unresolved cases should retain their unresolved status.

Changes to the scorer need scrutiny of their own. The authority responsible for a rule adopts its amendments. A change to detection or ranking can alter the evidence presented to that authority and the cases likely to receive attention. It needs a separate reviewer, an accountable review record, and disclosure to institutions relying on its summaries. Engineering approval alone does not answer who accepts the consequences of that change.

The [technical note](https://research.momentum.inc/papers/compounding-intelligence.html#auditing-the-layer-that-does-the-scoring) sets out all three duties. It reports no measured error rates or results of tests against manipulation of the ranking.

## Preserve the record that learning depends on

Structured memory offers an inspectable basis for analysis. The reporting institution should be able to trace a failure rate to its cases, observation count, rule context and time window. Statistical models can build on that record while retaining the ability to explain the evidence behind a recommendation.

Keeping raw records local also preserves a useful institutional boundary. Institutions can train a shared model by exchanging updates while every record stays local. The Observation Corpus shares statistical summaries and trains no common model. Shared aggregates still disclose information, and repeated releases can permit reconstruction.

The [Observation Corpus's release design](https://research.momentum.inc/papers/observation-corpus.html#sovereignty-and-sharing) uses population thresholds, cohort controls, contribution caps, and noise. It has no enforced cumulative disclosure ceiling across releases. The design sets the noise level by the largest change one record can make to the exact rate. It adds the noise to the midpoint of a band, then reports the band containing the result. With equal bands, a small change across a boundary moves the midpoint by a full band width. A privacy guarantee for the whole release must cover that jump and the counts and durations reported in bands without noise.

A successor officer should inherit the cases and the means to question how the system selected them. That includes the cases ranked too low for earlier review, the rule context that governed them, and the evidence supporting later corrections.
