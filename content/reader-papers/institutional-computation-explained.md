# Institutional Computation

## Abstract

A company secretary files a change of address at 16:59. Her delegation expires at 17:00. If her authority must hold when the register changes, the registrar must refuse the filing at 17:01. The filing exposes a general problem: institutional programs act while authority, evidence, rights, and resources change. Who may act, which rights survive and how much money remains uncommitted? For a finite workflow, working backwards from the goal identifies the choices that guarantee safe completion under every permitted response. An authority can reuse another's evidence and still decide the questions reserved to it.

## 1 A filing whose authority expires {#sec:filing}

Consider Cedar Works Ltd, the fictional company in *Programmable Institutions*, Section 2. Its secretary, Mira, may file a change of registered office until 17:00 on 30 September. The rule requires a board resolution and Mira's authority when the registrar changes the record. Mira submits the resolution and the proposed address, 12 Kestrel Road. The program checks her delegation at 16:59, but the request reaches the registrar's acceptance step at 17:01. The registrar must therefore refuse the change \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 2\].

The relevant event is the registrar's acceptance of the change into its authoritative record. The paper calls this event a *commit*. Authority means permission for the named person, action, object, and time. The first check establishes Mira's authority at 16:59. The registrar must check it at commit against the rule and record then in force.

Suppose the registrar accepts the same filing before expiry and every other condition holds. Its record changes from the old address to the new one. A *receipt* identifies both states, Mira, her chain of delegation, the board resolution, the rule and the acceptance time. To reconstruct the act, a reviewer also needs authorised access to the supporting records. The registrar remains the institution responsible for its record.

The registrar may also have to judge whether the evidence shows that the address is suitable for official service. The program records the question, evidence, permitted answers and the role authorised to answer. This unanswered question is a *discretion hole*. The request waits for an authorised answer that applies to this version of the filing. Neither a timeout nor a decision about a different address settles the question.

Mira can prepare the filing. Only the registrar can change the record, and only while the rule and Mira's authority permit it. *Programmable Institutions* makes that relationship precise for one institution's record. *One Entity in Many Jurisdictions* specifies the persons, rights, and actions that an authority evaluates. *Accession Networks* studies how independent authorities establish recognition relations \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Sections 2--4\]\[[1](#ref-entity){style="overflow-wrap:anywhere;hyphens:none"}, Section 2\]\[[3](#ref-accession){style="overflow-wrap:anywhere;hyphens:none"}, Sections 2, 4\].

## 2 Which person, which right, which action {#sec:rights}

An institutional record needs more than the company's name. One legal person can have several local registrations, each with its own authority, scope, and effective period. A UK branch remains part of the overseas company. A separately incorporated subsidiary is a distinct person. The formal construction records these relationships explicitly and takes their legal effect from the relevant law and instruments \[[1](#ref-entity){style="overflow-wrap:anywhere;hyphens:none"}, Section 2\].

Rights also require separate records. Registered ownership, voting power, a security interest, and participation in sale proceeds can belong to different persons. A *constituting act* is the instrument or authoritative event that creates the right. The record identifies the right, its kind, holder or beneficiary, covered assets, quantity, priority and effective period. An authorised assignment can change the beneficiary while preserving the link to the constituting act.

Take the assumed share arrangement in *One Entity in Many Jurisdictions*, Section 2, "Title, participation, and security." R holds 100 identified shares and their votes. C's security interest gives C first claim on sale proceeds up to ten currency units. B is entitled to 40 per cent of the remainder. If the received proceeds are 100, C receives ten, leaving 90. B receives 36 and R receives 54, so the three amounts exhaust the received 100 \[[1](#ref-entity){style="overflow-wrap:anywhere;hyphens:none"}, Section 2\].

The calculation preserves the assumed priority and participation terms. B's right to proceeds confers neither R's votes nor authority to spend R's cash. R's title remains recorded until an effective transfer changes it. Market value and proof of payment require separate evidence.

Even a share split needs a declared unit. The source's two-for-one split changes 100 covered shares into 200 replacement shares. Here the contract measures the right in old shares. Two fifths of 100 give 40 old-share units. Each new share represents half an old share, so its contribution is one fifth, giving $200/5=40$. Keeping the old two-fifths coefficient would incorrectly give 80. The contractual participation remains 40 per cent \[[1](#ref-entity){style="overflow-wrap:anywhere;hyphens:none"}, Section 2, "A split with retained participation"\].

The paper's theorem "Preservation of quantitative rights" compares the same named entitlements before and after a permitted corporate action. The right, beneficiary, governing act and unit stay fixed. Applicable instruments supply the action's authority and rights interpretation. For linear actions and calculations, equality on the test positions extends to all their rational linear combinations. If those combinations include every permitted position, the test is conclusive. In the split, one non-zero holding suffices.

The evaluation must also identify the exact proposed act. An *action context* names the legal person, instrument or right, operation, exact parameters, participants and their roles, purpose, destination, time and current rules. Permission to hold shares can coexist with a refusal to offer them publicly. The record must list every applicable requirement and the authority that imposes it. Choosing fewer registration labels cannot remove an applicable requirement \[[1](#ref-entity){style="overflow-wrap:anywhere;hyphens:none"}, Section 2, "Scoped action"\].

## 3 What the acceptance step must establish {#sec:acceptance}

Once the act is specified, the acceptance step must establish who may perform it. A delegation is a recorded grant of specified permission. The source calls it a *capability*. Its scope includes objects, actions, fields that may change, permitted judgment answers, validity, and further delegation limits. Each delegate receives a subset of the parent's authority. The number of further delegations allowed decreases at each step. One chain must cover the action, the object and every field the action may change. Every link must still be valid when the holder acts \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 3.1\].

For Mira's filing, permission to change an address does not authorize changing the shareholder record. The operation declares every field it may write. The acceptance step checks the actual change against that declaration and the same authority chain. A temporary shareholder change followed by restoration contains two observable changes when both states are externally visible. The record must retain both. Isolated private computation can remain hidden only when it has no external observer or dispatch capability \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 3.3 and Section 4, Corollary 1\].

The acceptance step must also check the facts on which its rule depends. A *dependency* is an observation that can affect the evaluation. It can be a value, a query result, or the absence of a conflicting record. The program must record all such dependencies and check them with the accepted change. A new conflicting judgment can invalidate an earlier evaluation even if every previously read document remains unchanged.

Complete dependency tracking must account for changes that act together. The source uses two false conditions joined by "and." Changing either condition alone leaves the result false, while changing both makes it true. Testing isolated changes would miss this dependency. For a fixed request and time, matching observations must give identical decisions, judgment references and proposed effects. Lemma 2 proves this for the paper's finite expression language. It tracks both branches of each conditional and each query's selection rule, source version and range version \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 3.2\].

Under assumptions F1--F10, Theorem 1 attributes each final field difference to an accepted change with a live authority chain and receipt. Corollary 1 extends the account to every observable write, including changes later reversed. The assumptions include exclusive control of authoritative writes, faithful effect declarations, complete judgments, atomic checks, authenticated actors, and trusted record time. They also require complete authority information at each use \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 4\].

The registrar may need a court's decision. A delegation can end through an external order before its printed expiry. A valid signature on the delegation cannot establish that no such event occurred.

Each required source therefore has a *coverage contract*. It identifies covered objects, event classes, jurisdictions, and the times covered by the evidence. It states acceptable delay, outages, conflict resolution, and legally sufficient conditions for present use. A delayed report can miss a revocation. The registrar needs a decision from the competent source at the time of use or a grant legally effective for that particular act \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 6.1\].

Retained evidence must include retrievable content. A *digest* lets a reviewer check a retrieved copy against the value computed from the original bytes. The evidence manifest records that value, custodians, retention duties and access conditions. Encrypted records require authorised decryption. Missing documents, missing keys, restricted disclosure, and invalid evidence produce different reconstruction results \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 6.2\].

These results establish execution relative to the encoded rule. If that rule omits a required legal condition, a perfectly reconstructed execution can still apply the wrong rule. Section 5.5 gives this counterexample explicitly. Legal validation must establish the rule's fidelity and the institution's authority for the stated act and time.

## 4 Resources already promised elsewhere {#sec:resources}

Delegation limits can fail through duplication even when every individual act has the right scope. Suppose a principal permits expenditure of 100 units and appoints ten delegates. Giving each delegate an independently spendable limit of 100 would permit aggregate expenditure of 1,000. All delegates must instead use the same underlying allowance \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 7.5\].

A *reservation* records capacity committed to an admitted command whose performance remains possible. Each limit counts spending and outstanding reservations by the holder and all its delegates. Suppose two direct delegates have limits of 40 and 60 and the full 100 remains free. They can reserve these amounts in turn and then act concurrently. Two commands cannot each reserve 100 at once. A new account alias or service identity creates no additional allowance.

Under the accounting rules of Theorem 3, "Aggregate economic attenuation," every limit satisfied at the outset remains satisfied. One admission boundary must own all counters and cover every command that can charge the allowance. Every possible charge is nonnegative, and its reservation must bound it under every permitted external outcome. The program checks and reserves the amount against every limit in the chain in one indivisible step.

An authenticated charge must fit the remaining reservation. The program subtracts it from the reservation and adds it to expenditure, leaving total use unchanged. An exact retry returns the original record without reserving twice. Each new dispatch requires current authority and complete dependency checks. While performance is uncertain, the reservation stands. Release requires proof that the command can incur no further charge \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 7.5\].

Cash needs its own ownership and use constraints. A *legal estate* is the body of assets and obligations to which a resource belongs under its governing arrangements. For a funding pool, use $c$ for recorded cash, $e$ for prior encumbrances, and $r$ for pending reservations. The uncommitted amount is $$f=\max\{c-e-r,0\}.$$ An additional payment requires enough free cash, permitted use, and current authority for the exact act. The program checks and reserves that cash atomically \[[1](#ref-entity){style="overflow-wrap:anywhere;hyphens:none"}, Section 2, "Estate-specific funding"\].

The source gives an operator estate with 100 units and a client estate with zero. A client payment of 80 fails even when one person controls both estates. An effective, permitted loan of 80 can leave their balances at 20 and 80, with a separate receivable and liability. If the operator already reserved 30, only 70 remains free, so that transfer fails its funding condition.

An allowance limits spending. The cash balance records the amount in the pool before any deduction for prior claims and reservations. If those commitments exceed the balance, the difference is a shortfall. An outstanding obligation states what someone must still deliver or pay. The record requires separate evidence that the responsible party performed the obligation.

## 5 Keeping a route to completion {#sec:completion}

An action can respect its allowance and still prevent completion. *Programmable Institutions*, Section 7.7, starts with 100 units. A permitted preliminary purchase costs 60, and every remaining delivery route requires another 60. With no further funding available, the purchase leaves 40 and prevents delivery. With the original 100, routes costing 90 and 80 are both viable under their stated outcomes \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 7.7\].

The program therefore needs a defined goal. *Safety* means that every reached state satisfies the declared restrictions. *Completion* means reaching an authorized terminal outcome within the specified remaining decisions. A refund qualifies only if the undertaking permits it in place of delivery.

With no decisions left, mark only the permitted terminal states. Work backwards one decision at a time. A permitted action needs at least one possible response. Keep it if every response stays safe throughout and ends in a state marked in the preceding round. Add the states that offer such an action. Theorem 4 identifies exactly the actions preserving guaranteed completion under this fully observed finite contract \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 7.7\].

The environmental contract lists the provider responses, evidence delays, authority changes, and losses the model admits. The guarantee covers only the listed events and outcomes. A response outside the contract requires a fresh analysis while existing duties remain recorded. A deadline requires a schedule and a bound on each round, including the time taken to decide.

Often the program does not observe the complete state. A delayed reply may leave the program unable to tell whether a delegation still holds. The paper represents this uncertainty by a nonempty set of possible states, called a *belief*. Here belief has no probability attached.

Each modelled state retains all history that constrains later responses. The contract also specifies exactly which evidence and timing the program observes. After each response the program keeps exactly the end states consistent with its actions and observations so far \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 7.8\].

Theorem 5 applies the backward construction to these sets. The chosen action must be executable in every possible state, and every permitted response must remain safe. Each observation must leave one policy that can finish within the remaining decisions from every state still possible. A guarded attempt can succeed under a live delegation and return a local refusal after revocation. The record retains the outcome and any outstanding duties. The program can declare completion only when every state still compatible with its evidence satisfies the goal.

In the service example one party reserves 80 units of money and the other a service slot. The contract requires a judgment within two requests. The program prepares the work, asks once and gets a pending reply, then asks again and obtains approval. In round four the program finds the delegation revoked and refuses the attempt, preserving both reservations and duties. The separately authorised owner transfers the unused reservation to a fresh command in round five and performs in round six. The payment of 80 and the service each occur once \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 7.8, Example 1\].

If the judgment itself refuses performance, the parties must cancel jointly, releasing both reservations and discharging both duties at once. The program cannot guarantee delivery when the judgment may refuse performance. Returning money alone leaves the other party's performance claim unresolved. The permitted terminal goal must cover the actual undertaking \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 7.8, Example 1\].

## 6 Reusing a determination across authorities {#sec:recognition}

An institutional workflow may need a determination already made by another authority. *Recognition* gives that determination stated local effect under an applicable rule or instrument. Its record identifies the original assertion, issuing authority, subject, permitted use, validity, and dependencies. The receiving authority retains each decision reserved to it. Recognized evidence can answer a specified question while leaving a separate local question pending or refused \[[1](#ref-entity){style="overflow-wrap:anywhere;hyphens:none"}, Sections 2 and 5\].

The source illustrates evidence reuse with a synthetic collection workload. Three authorities each require four common evidence answers and two local answers. Independent collection produces $3(4+2)=18$ answers. Permitted common collection produces $4+3\cdot2=10$, including all six local answers. An expired common observation requires a current replacement or leaves its question unresolved. A local refusal remains effective \[[1](#ref-entity){style="overflow-wrap:anywhere;hyphens:none"}, Section 10\].

Those counts measure stipulated collection work. Actual savings also depend on verification, coordination, maintenance, and local review. Recognition through an intermediary must account for every restriction and question along the route. *Accession Networks* retains the source assertions, applicable policy clauses, current answers, and evidence of their compatible use \[[3](#ref-accession){style="overflow-wrap:anywhere;hyphens:none"}, Sections 5.2 and 6.3\].

For each subject, the instrument ranks four classes of recognition, from lowest to highest, as none, conditional, partial and full. A route takes the lowest class agreed for any of its links. The summary takes the highest class among the routes, or none if there is no route. Different routes may supply different subjects, so that summary need not describe one usable route. Under a conditional policy, evidence retains its weight if the condition holds and carries none if it fails. A partial policy caps that weight. Evidence from several routes must be compatible and sufficient for the same request at the time of use. Each reserved question requires a valid answer from its own authority. The act still requires the destination's current permission, recorded separately.

## 7 Common filings and the terms they preserve {#sec:accession}

In this model, *accession* means joining a common instrument by a signed filing. The filing selects permitted limits on recognition and names any counterparties the authority refuses. Each side's refusal period begins on independently verifiable receipt of the other's authenticated notice. The registrar publishes the filings and effective dates \[[3](#ref-accession){style="overflow-wrap:anywhere;hyphens:none"}, Sections 2.2 and 6\].

In the three-authority example, A and C select full terms while B selects partial terms. B and C refuse each other. The filings produce reciprocal recognition between A and B on partial terms, and between A and C on full terms. They establish no direct relation between B and C. The route from B through A to C takes the lower of the two classes, partial \[[3](#ref-accession){style="overflow-wrap:anywhere;hyphens:none"}, Section 2.2\].

Under five conditions, accession and costless bilateral negotiation give exactly the same pairs and recognition classes (Theorem 4.5). The finite menu includes the unreserved option and combines limits by the lower class in each subject. Those limits apply reciprocally, and a fixed rule resolves declaration conflicts. Either party may refuse without giving reasons or obtaining the other's assent. A refusal affects only that pair.

Each authority must also file its actual limit, the same for every acceptable counterparty. Its refusals must identify exactly the unacceptable counterparties. Both methods then take the lower of the same offers in each subject. If neither side refuses and some recognition remains, the relation takes effect after both periods expire, subject to eligibility and effective dates \[[3](#ref-accession){style="overflow-wrap:anywhere;hyphens:none"}, Sections 4.1--4.2\].

The source's twenty-authority case uses one subject and no refusals. Every directed offer has full terms except authority 1's offer to authority 2, which has partial terms. Authority 1 files a conservative common partial cap, and everyone else files full caps. The relation between 1 and 2 remains partial under both methods. Relations between 1 and authorities 3 through 20 become partial under accession, although their bilateral terms would be full. All relations remain, but eighteen of the 190 pairs have weaker terms \[[3](#ref-accession){style="overflow-wrap:anywhere;hyphens:none"}, Section 4.6, "A useful profile beyond (H5)"\].

Proposition 4.7 fixes the bilateral refusals. Suppose each authority can file its lowest offer per subject across acceptable counterparties. With these strongest common limits a pair loses terms exactly where either limit falls below its bilateral class. Counterparty differences do not always cause a loss, because another authority's limits can already determine the weaker result. Pair-specific declarations can preserve the extra detail at their own information cost. Each of the twenty authorities still receives nineteen filings. Proposition 4.9a compares notices, updates, exceptions, certificate renewals, migration and exit over a common period \[[3](#ref-accession){style="overflow-wrap:anywhere;hyphens:none"}, Sections 4.3--4.5\].

## 8 What remains to establish {#sec:limits}

The constructions give explicit conditions for attributed changes, preserved rights, shared allowances, finite completion, and equivalent recognition terms. A registrar must show that every change passes the prescribed checks. *Programmable Institutions* leaves open formal verification, distributed execution, external effects, legal translation, oversight of judgments and limits on disclosure \[[2](#ref-institutions){style="overflow-wrap:anywhere;hyphens:none"}, Section 10\].

*One Entity in Many Jurisdictions* leaves the completeness of its institutional vocabulary and the prevalence of required human judgment open. In *Accession Networks*, recognition through an intermediary has legal effect only if the applicable law or an express term of the governing instrument authorises that route. Willingness and repeated use require observation. The inspection model needs evidence of detection, collection of forfeited collateral and timely access to qualified staff \[[1](#ref-entity){style="overflow-wrap:anywhere;hyphens:none"}, Section 8\]\[[3](#ref-accession){style="overflow-wrap:anywhere;hyphens:none"}, Sections 7.4, 7.8, and 10\].

## 9 Technical reading map {#sec:reading}

For the identity and rights model, read *One Entity in Many Jurisdictions*, Section 2. Its named results cover reuse without widening an act, action-complete admission, quantitative rights, earned claims, and estate-specific funding. Sections 5 and 10 develop recognized evidence and the synthetic collection workload. Section 8 separates written proofs, finite checks, cited mechanization, and open obligations.

For current authority, read *Programmable Institutions*, Sections 3--6. Section 3 defines requests, capabilities, judgment use, dependencies, and observable effects. Section 4 states F1--F10, Proposition 1, Theorem 1, and Corollary 1. Sections 6.1--6.2 specify source coverage and retained evidence. Then read Section 7.5, Theorem 3, for shared allowances, and Section 7.6, Proposition 2, for authority over affected rights. Sections 7.7--7.8 contain Theorems 4--5 and their complete finite environmental contracts.

Section 7.5.1 gives the bounded allocation certificate. It concerns a fixed set of divisible resources and obligations measured in one unit. In the network of compatible allocations, every flow from credits to obligations must cross each cut separating source and sink. A feasible flow whose value equals the capacity of a cut is therefore optimal. Its optimality result excludes external performance, settlement, and recovery.

For recognition relations, read *Accession Networks*, Sections 2.2 and 4.1--4.3. Theorem 4.5 states equivalence under H1--H5, and Proposition 4.7 characterizes lost terms. Sections 4.5--4.6 supply lifecycle costs and the twenty-authority example. Proposition 5.5 computes coordinatewise route summaries. Section 6.3 gives their joint evidence requirements and current local decisions. Section 10 records the remaining institutional and empirical obligations.

## References

::: {#ref-entity}
:::

**\[1\]** Raeez Lorgat. *One Entity in Many Jurisdictions*. September 2026.

::: {#ref-institutions}
:::

**\[2\]** Raeez Lorgat. *Programmable Institutions*. September 2026.

::: {#ref-accession}
:::

**\[3\]** Raeez Lorgat. *Accession Networks*. September 2026.
