# How Rules Evolve

A financial institution holds \$3 million in capital. Its regulator raises the minimum requirement from \$1 million to \$5 million. Last month the institution cleared the minimum by \$2 million. On the same figures it now falls \$2 million short. Its options include raising capital, restructuring if that changes the requirement, and leaving the regulated business.

The earlier evaluation still matters. Investors, counterparties, and supervisors may have relied on it. They need to know which rule applied, what facts supported the decision, and what the change means for work already underway.

A rule system must keep those questions answerable as the law changes. It must also handle replacements that change the categories in which an earlier decision made sense.

## Preserve the decision and its context

For the capital example, assume the new requirement takes effect prospectively without transitional relief. The institution satisfied the old threshold and fails the new one. Both results belong in its record, each with its rule, evidence, and time.

There are three different questions. What supported the recorded decision? How does the applicable law now assess the earlier event? What may the institution do today? A later law, judgment, or newly discovered fact can change the second or third answer without changing what the institution relied on.

[Lex](https://research.momentum.inc/papers/lex.html#revocation-and-temporal-tagging) gives these questions separate forms. Historical reconstruction uses the evidence and rules on which the institution based its decision. Legal assessment names the legal time, evidence view, and governing policy. Current permission checks the intended act and the stage at which authority must hold.

Retroactive law makes the separation necessary. In *United States v. Carlton*, an executor bought shares with estate funds and sold them to an employee stock ownership plan in 1986. In 1987 Congress restricted the estate tax deduction for such sales to shares the deceased had owned directly just before death. The estate lost the deduction. The Supreme Court held that applying the amendment to the 1986 sale satisfied due process. Congress had acted promptly, and the Court found the short period of retroactivity a rational way to prevent an unintended loss of revenue. [Official judgment, pp. 30–35](https://www.govinfo.gov/content/pkg/USREPORTS-512/pdf/USREPORTS-512-26.pdf).

An immediate invalidation creates a different transition. On 16 July 2020, in *Schrems II*, the Court of Justice invalidated the European Commission's adequacy decision for the EU–U.S. Privacy Shield. There was no grace period. The record of an earlier transfer could still show why the exporter had relied on that decision. To continue those transfers the exporter needed another ground under Chapter V of the General Data Protection Regulation (GDPR). [Court of Justice judgment and summary](https://eur-lex.europa.eu/legal-content/EN/SUM/?uri=CELEX%3A62018CJ0311).

The system records an invalidation or retroactive amendment as a new authoritative event. It then records the resulting assessment with its own context. An unrelated later timestamp cannot displace an earlier act. Supersession requires the authority and procedure applicable to that change.

## Two dates, two views of the same day

Publication and legal effect can fall on different dates. A rule published in March may take effect in June. A curative statute published in June may apply from January.

Suppose the June statute covers an event on 15 March. To reconstruct the March decision, an auditor uses the rule the institution applied that day. To assess the legal consequences of the same event after enactment, the auditor must take the June statute into account.

The statute appeared in the official gazette on 1 June, but the institution entered it in its database on 10 June. An auditor looking back to 5 June would find the statute in the gazette and miss it in the database.

Snodgrass and Ahn distinguish the time for which a fact holds from the time for which the database contains the entry. Here valid time begins in January and transaction time on 10 June. Publication on 1 June is a separate fact. The institution keeps each edition, its dates and the authority for each change. A new entry can shorten the period for which an earlier rule applies without erasing the earlier entry.

In a simple chain each edition has at most one predecessor and at most one successor. A repeal can remove one section and leave the rest of the Act in force. A graph can link each amendment to the provisions it affects. Where two amendments overlap, the institution still has to establish which provisions govern and when.

Comparing editions identifies the changed rules, and the decision records show which evaluations used them. Those evaluations are candidates for review. A new exception also requires a search for cases that meet its conditions. Where both editions decide the same question deterministically, running them on the same facts isolates the effect of the change. A changed threshold need not change every affected institution's result. Here the verdict changes exactly when capital is at least \$1 million but less than \$5 million.

## What replay requires

A historical decision needs a stable reference to the exact rules it used. Content addressing supplies that reference through a hash of a canonical encoding. The institution records the digests of the rules, facts and evaluator alongside the result and the relevant dates. At the time of the decision an independent custodian takes a digest of the whole record. A reviewer recomputes it with the same collision-resistant hash function and compares the result with the custodian's copy.

Reconstruction also requires the materials behind those digests. The reviewer needs the rule text, facts, evaluator, and any recorded external responses. With all the original inputs, the reviewer can reproduce the result or identify a discrepancy if the evaluation is deterministic and terminates.

A digest alone cannot reproduce its missing contents. [Programmable Institutions §6.2](https://research.momentum.inc/papers/programmable-institutions.html#retained-evidence) therefore distinguishes successful verification from missing data, unavailable keys, restricted disclosure, and invalid evidence. A receipt can still show the verdict and the digest of a missing document.

That distinction matters when retention duties end or law permits deletion. The GDPR limits the right to erasure where processing is necessary to comply with an obligation under EU or Member State law. The same applies where the data are necessary to establish, exercise or defend legal claims. A duty to keep a file gives no general right to inspect it. If lawful erasure leaves a required input unavailable, the reviewer can no longer replay the decision. The system should record that change explicitly. [GDPR Article 17](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng).

Replay tests whether the recorded evaluator gives the same result on the recorded inputs. A badly translated rule can replay perfectly. The reviewer can use a recorded human judgment or oracle answer as an input even while its accuracy remains in dispute.

Replaying an old payment record must also remain separate from sending payment instructions. The replay routine can read the record but cannot instruct the bank. Any new action requires its own current authority. Otherwise, an audit could repeat the act it was meant to inspect.

## Some replacements change the question

Raising the capital threshold changes a parameter within an established framework. Replacing principles-based securities regulation with a prescriptive regime can change the categories of assessment themselves.

Three kinds of change need different treatment:

1. **Value changes** preserve the evaluator and the question. A number, date, or list entry changes. Old and new results remain directly comparable.
2. **Schema changes** alter inputs or categories. A register translates both “expired” and “revoked” as “inactive”. The new status alone cannot tell the regulator whether it revoked the licence.
3. **Replacements** introduce a framework in which some old propositions have no counterpart. Those propositions retain their meaning within the framework that produced them.

Calling a mapping “complete” requires evidence that it covers every status the migration must handle. Calling it “lossless” requires evidence that it preserves the relevant propositions. In a finite table, group the old statuses by their new status and compare the answers to each question. A common answer can be assigned to the new status, but two different answers cannot be recovered from that status alone. An untranslated status should remain visibly untranslated. Assigning it a convenient default would erase the distinction the migration needs to explain.

[Lex §3.3](https://research.momentum.inc/papers/lex.html#pack-evolution) describes a narrower, typed form of rule change. A `Rewrite` keeps each old rule or records its repeal. Rules active in both editions retain their types, and the new edition cannot have an earlier effective date. A derivation witness records which rules support a conclusion. The translation must supply a new witness for every old one, even when the verdict changes. Lex leaves open how to compose partial translations that identify the cases they cannot carry over.

A new framework may ask a different question. A finding that a broker treated a client fairly cannot by itself tell us when the client received a prescribed notice. Preserving the old answer and its context can be the correct outcome even when translation fails.

## Who may change the amendment rule?

The procedures for changing rules are themselves rules. They identify who may propose an amendment, which approvals it needs, and how it takes effect. Hart called these rules of change. Ross and Suber examined the problem of a procedure amending its own authority.

Constitutions make different choices about that problem. Germany's Basic Law bars amendments affecting the division of the Federation into Länder or the principle that the Länder participate in legislation. It also protects the principles laid down in Articles 1 and 20. Article V of the United States Constitution requires a state's consent to any amendment depriving it of equal suffrage in the Senate. [German Basic Law, Article 79](https://www.gesetze-im-internet.de/gg/art_79.html), [U.S. Constitution, Article V](https://www.archives.gov/federal-register/constitution/article-v.html).

Section 268 of New Zealand's Electoral Act 1993 protects specified electoral provisions. Changing one requires the support of three quarters of all House members or a majority of valid votes in a referendum. Section 268 itself falls outside that protection. Parliament's 2023 account explains that an ordinary majority could in theory repeal it first. Using that route to circumvent the protection would be constitutionally improper. Under the orthodox account of UK parliamentary sovereignty, Parliament can change its predecessors' laws, while conventions constrain how that power is used. [New Zealand Parliamentary Practice, §14.2.6](https://www3.parliament.nz/en/visit-and-learn/how-parliament-works/parliamentary-practice-in-new-zealand-2023-by-chapter/chapter-14-the-basis-of-parliamentary-procedure/), [UK Parliament on sovereignty](https://www.parliament.uk/site-information/glossary/parliamentary-sovereignty/) and [conventions](https://www.parliament.uk/site-information/glossary/conventions/).

Can an amendment lower the threshold for its own adoption?

Suppose a protected clause can change only with the signatures of both a director and a trustee. The director proposes to dispense with the trustee's signature. The proposal still needs it.

The [Sovereign Jurisdiction Network's protected-floor construction](https://research.momentum.inc/papers/sovereign-jurisdiction-network.html#sec:governance) puts the list of required signatories outside the policy under amendment. The validator must verify a signature on the exact replacement under each required key. If the institution fixes the list and signatures are unforgeable, an ordinary amendment cannot supply a missing signature.

Key custody determines whether that protection remains useful. With control of the required keys, someone can satisfy the validator without the signatories' consent. Loss of a required key can prevent them from signing a new amendment. A recovery process needs its own valid authority. Participants can also abandon the system and establish another. The old record still shows which amendments passed under the rules then in force.

## Keep unfinished work through the transition

A rule change reaches institutions with applications, payments, disputes, and renewals already underway. For each class of unfinished work the institution must establish which rule governs the next step. A general rule on the effect of repeal can settle the question even when the new law is silent.

A transition provision can permit an application begun under the old rules to finish on those terms. A sanctions designation or emergency suspension can instead require a halt. The applicable instrument selects the treatment. An automatic assumption of grandfathering would bypass that decision.

When work stops, the institution records the exact request, the evidence, unanswered questions, resource reservations and outstanding duties. A reservation can expire during the suspension. Before resuming work under a new procedure, the institution checks its authority to transfer the file and confirms what remains available. An old answer remains in the history while its current use receives a separate check. Replacing the workflow does not itself answer a pending question or discharge an obligation.

Running old and proposed rules side by side helps expose the consequences before activation. Each evaluation names its rule. Comparison can show agreement, disagreement, or a proposition that has no counterpart in the other framework. Both rules might ask whether notice arrived on time. A missing delivery date can leave that question unanswered under both. Counting only changed verdicts would miss cases that no longer fit the new categories.

A cut-off for new applications can leave earlier ones under the old rules. The institution must also provide for any reassessment or appeal the law requires. The historical record remains subject to its retention and evidence duties.

## Prepare for a possible successor

A regulator can test a plausible next framework before deciding to adopt it. Suppose the proposed securities rule requires clients to receive a notice before their first trade. Which files record both times? The useful output includes the proposed translation, declared losses, examples that resist translation, and the consequences for unfinished work.

For rules written as arbitrary programs, no algorithm can always decide whether the new status preserves the old answer. Fix a program and its input. Given a step limit, the old rule runs the program for at most that many steps and reports whether it prints a zero. The new rule assigns one status to every limit, including zero, where the old answer is no. The translation therefore loses information exactly when the program eventually prints a zero. Turing proved that no algorithm decides this question for every program (§8 of his paper on computable numbers, p. 248).

A rejected proposal can still leave useful tests and worked examples. A second proposal might use the same test of whether notice preceded a trade. The regulator still has to check the mapping and its authority to adopt the new rule. The cost of preparing for a change that never comes has to be weighed against what the regulator learns before deciding.

Suppose the institution with \$3 million in capital applied to renew its licence last month. It met the minimum at filing. If the law requires a fresh test when the regulator decides today, it falls \$2 million short. The renewal file needs both results and the rule that tells the regulator which one governs.

## References

Hart, H. L. A. (1961). *The Concept of Law*. Oxford University Press.

Kuhn, T. S. (1962). *The Structure of Scientific Revolutions*. University of Chicago Press.

Ross, A. (1969). “On Self-Reference and a Puzzle in Constitutional Law.” *Mind*, 78(309), 1–24.

Snodgrass, R. T., and Ahn, I. (1985). “A Taxonomy of Time in Databases.” *Proceedings of the ACM SIGMOD International Conference on Management of Data*, 236–246.

Suber, P. (1990). *The Paradox of Self-Amendment: A Study of Law, Logic, Omnipotence, and Change*. Peter Lang.
