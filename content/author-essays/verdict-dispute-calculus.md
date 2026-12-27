# When Sovereigns Disagree

Two jurisdictions evaluate the same transaction. One permits it and the other refuses it. Each may have applied its own rules correctly.

Cross-border cooperation has to accommodate that difference. Where its law permits, a receiving authority can recognise foreign evidence and still make its own decision. It also needs a way to respond when the same issuer makes conflicting statements about the same evaluation.

Signed records make that distinction concrete. The issuer signs its answer together with the question and the inputs it declares. If it undertakes to give one answer and signs two incompatible ones, the recipients can prove the contradiction by comparing their copies.

## Fix the question before comparing answers

Pakistan's and Singapore's securities regulators apply different rules. Their conclusions can differ because their mandates, policy choices, and legal requirements differ. If a transaction needs both approvals, a single refusal stops it even when both regulators are right.

Self-contradiction presents a narrower question. Did one authority, acting in the same role, give incompatible answers to the same question with all the inputs fixed?

A signed verdict must identify the issuer, subject, domain, outcome, governing rules, evidence, and evaluation context. The context includes any authority records, key-status information, evaluation time, and ordering that can affect the answer. The issuer pins each input by including a collision-resistant hash of its canonical encoding in the signed verdict. Retained copies allow another party to check them.

The verdict also needs an evaluation identifier. In a bilateral session, the parties fix it alongside the operation key. Every authenticated message binds both identifiers. Another possible construction derives it from the subject, domain, and pinned inputs. The issuer must have no freedom to change that identifier merely to avoid comparison. The evaluator's answer must depend on the substantive inputs rather than the identifier itself.

A historical verdict can remain authentic while exceeding the receiving institution's maximum accepted age or falling outside its current-use validity interval. Those freshness checks govern present reliance. They leave the comparison of the original statements unchanged.

The result need not be binary. An applicable evaluation can be NonCompliant, Pending, or Compliant. NotApplicable and Exempt concern applicability on a separate axis. If one authority returns Pending and another NotApplicable, none of the five labels records both findings. [How Compliance Composes](https://research.momentum.inc/papers/how-compliance-composes.html#ca:mixed-axis) keeps each authority's verdict and reports the most restrictive applicable grade alongside the findings on scope.

Consider a compliant verdict on Monday, a sanctions update on Wednesday, and a refusal on Friday. Suppose the rule bars a payment precisely when the payee appears on the list in force. Wednesday's update added the payee, absent on Monday and still listed on Friday. The same rule gives both answers. Comparing complete pinned inputs avoids an arbitrary rule about how quickly verdicts may change.

Now suppose the issuer signs both a clearance and a refusal for Monday's check. The verdicts bind the same role, question, evaluation identifier and inputs. The pair is an equivocation certificate. A verifier checks both signatures and the conflict. Registry evidence supplies the key's attribution to the issuer. The argument assumes unforgeable signatures, authentic registration and status records, and the issuer's control of each authorised key at signing.

[Op: Compliance-Carrying Operations §3.8](https://research.momentum.inc/papers/op.html#sec:bsc) gives this result for its bilateral session. Two contradictory verdicts with valid signatures from one role at the same operation and evaluation produce a witness naming that role. Silence alone supplies no such witness. A local signing rule can seek to prevent such pairs, but imported evidence still needs an independent check.

A recipient can compare the signed commitments without first obtaining the files. Which answer follows from the rules? Where the rules determine a single answer, the recipient can replay the evaluation on the recorded inputs. Even under different identifiers, two different answers to that same question on those inputs cannot both agree with the calculation. That check requires all the inputs and the issuer's authenticated commitments to them.

A missing file or corrupted delivery can obstruct replay without establishing issuer misconduct. Before replay, the recipient must match each file to the hash in the signed verdict.

## Keep the statements available

A contradiction can remain hidden if each recipient sees only one statement. Recipients need to retain copies outside the issuer's sole control and compare authenticated histories. A corridor is an arrangement between two authorities for exchanging these records on agreed terms.

Suppose each issuer keeps one log for the corridor during an epoch, a period in which the configuration stays fixed. Each entry after the first includes the hash of its predecessor. In a non-empty log, the hash of the last entry is the head of the chain. The issuer signs the head, the corridor, the epoch and the height, or number of entries. Two different heads signed by that issuer for the same log, epoch and height form a fork witness. At different heights, recipients verify the intervening links to see whether the longer history extends the shorter.

Independent observers can retain signed statements of the chain's head and height. These observers, called watchers, supply evidence of what they received and checked. An honest watcher obtains the complete observation and checks the issuer's signature and the context before signing. Counting keys alone can overstate independence because one controller can hold several keys.

The [Sovereign Jurisdiction Network's watcher construction](https://research.momentum.inc/papers/sovereign-jurisdiction-network.html#sec:watchers) therefore distinguishes signing principals from control groups. Each principal in the authenticated register counts once, however many keys it holds. Three principals known to share a signing controller count as one group. A certificate for one observation requires a minimum number of principals and a minimum number of groups with verified control records. If dishonest principals cannot meet the first threshold, at least one honest watcher checked the observation. The same follows if all dishonest principals fall within fewer verified groups than the second threshold requires.

Recipients compare new verdicts with those they already hold. Watchers compare histories under the declared observation policy. Detection still depends on someone obtaining the relevant records. Between two signed heads, a recipient can verify every link and read every verdict. Even if the interval contains no refusal, the issuer could have sent one it never logged.

PeerReview uses signed logs to make faults demonstrable to third parties. SUNDR studies detectable forks in untrusted storage. Once two honest users sign incompatible histories, neither can see the other's subsequent updates without detecting the fork. Certificate Transparency lets monitors inspect logged certificates and check that the log grows only by appending entries. In Tendermint, conflicting pre-votes by one validator at the same height and round prove double signing. Casper forbids a validator to cast two distinct votes for the same target height.

A sovereign setting needs that accountability while preserving each participant's authority over its own substantive rules. A fork witness identifies the issuer that signed the conflicting heads. The governing instrument determines who can act on that evidence.

## Make future reliance depend on the evidence

The law and the corridor agreement determine how far a receiving institution may rely on a foreign verdict. It can require more local checking, reduce permitted exposure, or suspend new activity under its adopted rules.

Reliance has separate dimensions. An institution can accept evidence for an anti-money-laundering check and still have to decide whether it may transfer the underlying personal data. Operational limits govern transaction sizes, settlement windows, and concurrent activity. A reduction in recognition can require fresh local evaluation even where some foreign evidence remains reusable.

I would let a corridor earn wider limits gradually through clean performance. On proof of equivocation, the receiving authority would cut the limit on transactions relying on that issuer to a common floor. Each level would specify its limits and the evidence required for promotion. The corridor instrument would identify who may change treatment and how that decision takes effect.

Suppose the corridor admits payments worth 100 units a day and the floor is 20. Halving the margin above the floor twice brings the limit first to 60, then to 40. The first cut removes 40 units of daily capacity, the second 20. A direct cut from 100 to the floor removes 80 units at once. From 30 it removes 10.

A corridor already at the floor loses no further capacity through demotion. If yesterday's payments remain unsettled, today's allowance can add to the exposure. I would cap the total outstanding as well as the day's new business. Suspension can stop new admissions. Existing obligations still need their recorded path to completion, authorised suspension, or remedy.

Recovery would require the same evidence thresholds as a new corridor, with no automatic restoration of former standing. The policy must specify what counts as clean performance and how to measure it. A month without a complaint means little if the issuer signed no verdicts.

The [Sovereign Jurisdiction Network](https://research.momentum.inc/papers/sovereign-jurisdiction-network.html#sec:governance) sets out who can change recognition. A destination may tighten treatment prospectively under its local rule. Loosening requires ratification by both endpoints, notice along the route and checks on the evidence that travels with the verdict. Shared reliance on sanctions checks also requires a current certificate of shared authority and a revocation check. A reputation score cannot replace those acts.

Two failures need different treatment. An invalid signature gives no authenticated statement by the named issuer. Rejecting it while leaving that issuer's standing unchanged prevents third parties from causing demotion with arbitrary bytes.

Suppose the verdict is authentic and every required input matches the issuer's commitment. If the rule determines a single outcome and replay gives a different answer, one signed verdict suffices to show the error. An adopted floor policy can assign that failure the same consequence as an equivocation certificate. Missing inputs instead leave the dependent check unresolved.

Key compromise requires its own status and recovery procedure. Historical evidence identifies the key and recorded context. If the key was compromised on Wednesday, a trusted independent timestamp from Monday can establish that the signature already existed. The date on the verdict alone cannot establish that. Current reliance checks the applicable revocation and compromise information. Adjusting a score cannot restore control of a stolen signing key.

Watchers can also post bonds under a separate instrument. A fork witness may satisfy an evidentiary condition for liability. Drawing the bond still requires the governing liability decision, custodian mandate, and funded balance. The draw must stay within the mandate and the amount left after reservations and other encumbrances. Confirmation of the custodian's debit alone cannot establish what the beneficiary received. The [bond construction](https://research.momentum.inc/papers/sovereign-jurisdiction-network.html#sec:governance) keeps those stages separate.

## Give contested decisions an independent forum

Integrity checks establish whether an artefact matches its commitment, whether a signature verifies, and whether a result reproduces from complete inputs. They give a tribunal a record whose origin and preservation can be examined.

Interpretation asks what that record means. Suppose a receipt records only the seller's handover of the goods to the first carrier. Both parties accept that record. Has the seller delivered? If handover to that carrier completes delivery under the contract, the receipt proves delivery. If the seller promised delivery to the buyer's warehouse, the receipt leaves arrival unproved.

The corridor instrument should identify the forum and governing procedure before a dispute arises. An evaluated entity or relying counterparty may have standing to submit a challenge. Submission standing and reliance alone do not establish arbitration consent or authority to bind another party. Each claim needs its own effective jurisdictional basis.

[Recourse](https://research.momentum.inc/papers/recourse.html#sec:tiers) separates those matters. Its record procedure can answer a bounded question against a complete snapshot. A gap in a required log interval leaves the question unresolved. A legal question reaches an authorised adjudicator under the applicable procedure.

Routine integrity checks precede those routes. Under Recourse, any allegation that the record is compromised goes to the full tribunal. Otherwise, the challenged mechanism would decide whether its own evidence could be trusted. The tribunal hears a claim of equivocation even when both signatures verify.

A machine extract, an adopted contractual determination, and an arbitral award also have different effects. The extract reports evidence. A contractual determination depends on the parties' effective adoption. Under [Recourse §6](https://research.momentum.inc/papers/recourse.html#sec:determination), any party can require adjudication within the published period without having to show an error. The determination then ceases to bind and the tribunal can consider it as evidence. An award comes from the tribunal's own proceeding and authority.

Correction preserves the earlier record. Under Recourse, the operator's duty to re-evaluate after an award comes from the corridor agreement. A sovereign issuer conducts its own re-evaluation. It signs a fresh verdict under a new evaluation identifier, with the ruling among its pinned inputs. Earlier statements remain available for audit and challenge.

Under this arrangement, an award itself cannot rewrite a sovereign recognition decision. Any resulting record change requires the competent authority's own signed act under its governing instrument. A proven contradiction can support a reliance change, while the adopted policy determines who may make that change and when.

## What makes the cost credible

Suppose equivocation gives an issuer an extra 10 units today. The only penalty is demotion, which would cost 40 units in today's money. If the chance of detection followed by demotion is one in four, the expected cost is 10. A risk-neutral issuer is indifferent. It strictly prefers consistency when the expected cost exceeds the gain. That comparison needs transaction stakes, detection probability and delay, the recovery schedule, and the participant's valuation of future activity.

What does it cost to lose 80 units of daily capacity? For an issuer with demand of 15 units a day, neither daily limit binds. Delays and repeated local checks can cost it money throughout recovery. A participant expecting little future activity may assign those costs little weight. A large one-time gain may exceed them. Establishing deterrence therefore requires a payoff model and evidence for its parameters.

Consistency also leaves two substantive failures unresolved. An authority can apply a bad rule consistently. It can consistently attest fabricated facts, then replay cleanly against those fabrications. Legal review and evidence about the world remain necessary in both cases.

Sovereigns can cooperate while applying different laws. Each issuer binds its verdict to an identifiable question and complete inputs. Recipients retain the evidence, contest its meaning through the proper forum, and change their own reliance through authorised acts.

## References

Buchman, E. (2016). *Tendermint: Byzantine Fault Tolerance in the Age of Blockchains*. Master of Applied Science thesis, University of Guelph.

Buterin, V., and Griffith, V. (2017). “Casper the Friendly Finality Gadget.” arXiv:1710.09437.

Haeberlen, A., Kuznetsov, P., and Druschel, P. (2007). “PeerReview: Practical Accountability for Distributed Systems.” *ACM Symposium on Operating Systems Principles*.

Jøsang, A., and Ismail, R. (2002). “The Beta Reputation System.” *15th Bled Electronic Commerce Conference*.

Kamvar, S. D., Schlosser, M. T., and Garcia-Molina, H. (2003). “The EigenTrust Algorithm for Reputation Management in P2P Networks.” *WWW 2003*.

Laurie, B., Langley, A., and Kasper, E. (2013). *Certificate Transparency*. RFC 6962.

Li, J., Krohn, M., Mazières, D., and Shasha, D. (2004). “Secure Untrusted Data Repository (SUNDR).” *OSDI 2004*.
