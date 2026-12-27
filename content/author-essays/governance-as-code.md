# Corporate Governance Is a Protocol

A seven-seat board has two vacancies. Three directors attend a meeting and all three support a motion. Have they authorized the action?

The answer depends on what the quorum counts. A majority of filled seats requires three directors. A majority of prescribed seats requires four. The same attendance and unanimous vote can therefore produce different results under different governing documents.

Abstentions create another distinction. Five directors attend, two vote in favor, one votes against, and two abstain. The motion has a majority of votes cast. It lacks a majority of directors present.

Corporate governance turns on these details. Articles, bylaws, shareholder agreements, and statutes determine who may act, who must participate, and which approvals an action requires. Software that prepares resolutions, collects votes, or submits filings needs an exact account of those rules. A voting fraction alone leaves most of the decision unspecified.

## What a vote counts

Florida's ordinary board defaults illustrate both cases, assuming equal voting rights. Quorum requires a majority of the prescribed number of directors. Approval requires a majority of directors present when the vote occurs, with quorum present. Except where the statute provides otherwise, the articles or bylaws can vary the quorum and raise the approval threshold. They cannot set a quorum below one-third of the prescribed number. Under the defaults, the three-director meeting lacks quorum, and the two-to-one vote among five attendees fails. [Florida Statutes §607.0824](https://www.leg.state.fl.us/Statutes/index.cfm?App_mode=Display_Statute&URL=0600-0699/0607/Sections/0607.0824.html).

Other decisions use other denominators. At a Cayman general meeting, a special resolution requires at least two-thirds of the eligible members voting in person or by permitted proxy. The articles can require more. A poll follows members' voting entitlements, which may differ from a headcount. Abstentions fall outside the fraction. Delaware ordinarily requires a majority of the voting power of all outstanding stock entitled to vote on a charter amendment. Eligible shares left unvoted remain in that denominator. The same test applies separately to each class entitled to a class vote. The statute makes exceptions, and the charter can require a larger majority. [Delaware General Corporation Law §242](https://delcode.delaware.gov/title8/c001/sc08/index.html#242).

A governance specification must distinguish prescribed seats, directors in office, directors present, votes cast, and outstanding voting shares. It must also identify eligibility, voting weight, class rights, and the applicable exceptions. Two rules can use the same fraction and authorize different actions.

Notice has its own purpose and source. Florida permits regular board meetings without notice by default. Special meetings generally require at least two days' notice, unless the articles or bylaws provide otherwise. The notice identifies the date, time, and place. It need not state the purpose unless the articles or bylaws require it. Counting votes faster cannot shorten the notice period. Under §607.0823 a director can sign a waiver before or after the meeting. Attendance also waives notice unless the director objects that the meeting was unlawfully called or convened and withholds assent. The director must object at the start or promptly on arrival. [Florida Statutes §607.0822](https://www.leg.state.fl.us/Statutes/index.cfm?App_mode=Display_Statute&URL=0600-0699/0607/Sections/0607.0822.html).

The notice of a Cayman general meeting must identify a proposed special resolution as such. The company's regulations govern the notice period. Where the model articles in Table A apply, they require at least seven days' notice, excluding the day of service and including the meeting day. Shorter notice requires the consent of every member entitled to notice of that meeting. If no regulation governs how to call the meeting, five days' notice served on every member suffices. If the articles allow a written special resolution, all members entitled to vote at a general meeting must sign. [Cayman Companies Act, sections 22, 60–61 and Table A](https://legislation.gov.ky/cms/images/LEGISLATION/PRINCIPAL/1961/1961-0003/1961-0003_2026%20Revision.pdf).

## Separate the rules from their execution

A lawyer should be able to compare the specification with the governing documents without reading the software that collects votes.

The specification declares the authorities, maps corporate actions to required approvals, and states each approval's procedural parameters. Those parameters include the eligibility basis, quorum, approval threshold, and notice period. The execution engine creates the approval record, collects signed votes, and checks the declared conditions.

Share issuance shows why the mapping matters. In Florida the board ordinarily approves the issue and must find the consideration adequate before the company issues the shares. The articles can reserve the powers in [Florida Statutes §607.0621](https://www.leg.state.fl.us/Statutes/index.cfm?App_mode=Display_Statute&URL=0600-0699/0607/Sections/0607.0621.html) to shareholders. Cayman allotment depends on the company's articles. Under Table A the directors manage the company, subject to powers reserved to the general meeting. The members can increase share capital by ordinary resolution. Unless the general meeting directs otherwise, the company must first offer the new shares in proportion to existing holdings as far as practicable. The offer goes to those entitled to notice of general meetings on the offer date. It specifies the number of shares and a deadline for acceptance. If a recipient declines or lets the offer lapse, the directors can place those shares elsewhere. A company can exclude or modify those model provisions. The same operation can therefore require different approvals and preliminary steps.

When the software loads a specification, it can check that each reference to an authority matches a declaration and each threshold names a basis. Legal review must establish that those declarations correspond to the controlling instruments. A well-formed specification can still encode the wrong rule.

Each specification receives a content address: a cryptographic hash of its canonical encoding. The encoding includes every authority, threshold and notice requirement. Collision resistance means that finding two different encodings with the same hash is computationally infeasible. An amendment creates a new specification while historical decisions retain their references to the text they used.

Two motions at the same meeting can have the same specification hash. The signed approval record must therefore identify the company, the particular decision and the exact motion as well as the hash. An auditor hashes the retained specification and checks the result against the signed hash. The auditor can then compare the rules with the governing documents in force at the time. A label outside the scope of the signature can change without invalidating it.

Jurisdictional differences should enter through the specification wherever the engine supports their procedures. A new procedure outside that supported model requires an extension.

## Combine approvals without replacing them

A board decision taken at a meeting can involve notice, convening, quorum verification, voting, and minutes, followed by any required filing. A shareholder process may add a record date, proxies, tabulation, and certification. A merger can require approvals from both entities and a regulator, depending on its legal route.

Sequencing and parallel composition give a compact account of these dependencies. Write `;` for “then”. The two sides of `∥` can proceed independently, and both must succeed before the next step. The first sketch follows a board decision through to filing.

```text
notice ; convene ; quorum
; vote ; minutes ; file
```

A merger can have the form:

```text
((board_A ; shareholders_A)
∥ (board_B ; shareholders_B))
; regulatory ; close
```

These are workflow sketches. Their steps acquire meaning from the applicable rules. In the first, the board must still have a quorum when it votes. A defeated motion goes into the minutes and the filing stops. The notation allows a finite number of steps, with branches determined by facts known at the point of choice. It excludes recursion, communication between parallel branches, and nondeterministic choice.

Conditional board approval can fit this fragment. The board approves subject to regulatory clearance. Its resolution supports the application, and closing waits for clearance. In `board ; regulatory ; close`, a refusal ends this route to closing.

A joint venture may require different approvals from three entities. A recognition agreement may require each jurisdiction to complete its own adoption procedure. Each participant supplies its own authorized act. A protocol vote among software operators cannot replace a required board, shareholder, or sovereign approval.

In the merger above, both companies must approve the same agreement. Extra votes at one cannot make up a shortfall at the other. Combining compliance evidence retains every applicable restriction. On the scale NonCompliant, Pending, Compliant, the strictest applicable grade for each question prevails.

The full record also retains applicability, exemptions, evidence, and reserved local decisions. A favorable result for one participant cannot remove another participant's applicable prohibition. [How Compliance Composes](https://research.momentum.inc/papers/how-compliance-composes.html) develops that richer record and the conditions governing its combination.

## Authority must still exist when used

A board decides collectively. An officer acts within delegated authority. A service provider may have a specific filing mandate. Corporate groups can also grant powers across entities where the relevant instruments permit them.

An authority graph records these relationships. Each directed connection names the grantor, delegate, matters, permitted actions, and validity conditions. A cross-entity delegation also identifies its institutional basis. A program filing a return for an officer can trace the mandate back to the board resolution that gave the officer that power. A delegate can pass on only the powers it received, and only with authority to delegate them.

Resolving that chain once is insufficient for a later act. A delegation can expire or be revoked while a filing waits in a queue. If authority must hold when a record changes, the system checks the grant, its scope and its conditions as part of that change.

[Programmable Institutions](https://research.momentum.inc/papers/programmable-institutions.html#the-smallest-example) gives a concrete example. A secretary's delegation expires at 17:00. Preparation at 16:59 cannot authorize a record change at 17:01. The registrar checks authority when committing the change.

Some decisions also require judgment. A rule may demand satisfactory evidence, a fitness determination, or an approval by a named office. [Lex](https://research.momentum.inc/papers/lex.html) records the exact unanswered question, permitted answers, and authority entitled to answer. The signed answer binds the request, rule, and supporting context. If the question changes, the decision maker needs permission to reuse the earlier answer and evidence that it applies to the new request. Waiting longer cannot supply the missing judgment.

## Preserve the evidence behind the count

A secretary can check attendance in a room. Suppose the Florida board's bylaws set the quorum at three and leave the approval rule unchanged. With three directors present, two votes to one carry the motion. With two more directors present but abstaining, the same votes fail. The three signed votes alone cannot establish how many directors were present. An electronic process needs evidence of who was eligible and what each person authorized.

Under the procedure described here, each signed ballot identifies the company, the decision and the motion. It records the vote and the specification hash. The signed ballot also shows which voting rights the voter exercised for each choice. For shares, it gives the registered holding and the number voted each way by class and, where relevant, by series. Verification checks the signature, eligibility, and timing. A Delaware stockholder entitled to vote can appoint a proxy under [Delaware General Corporation Law §212](https://delcode.delaware.gov/title8/c001/sc07/index.html#212). The verifier checks the grantor, the proxy holder, the voting weight and the scope and validity of the proxy when used. After applying valid changes and revocations, the verifier counts each right at most once in each tally to which it belongs. The same vote can count towards both an overall majority and a class majority. Quorum and approval use the declared bases. The approval record retains individual attribution so an auditor can establish who voted and how.

How can an auditor check the procedure and repeat the count?

- The register keeper supplies a signed, dated eligibility snapshot for each relevant record date or voting time. For shareholders, it shows the rights attached to each holding and any paid-up amounts or outstanding calls on which those rights depend. Notice and voting can have different record dates.
- Identity records link signing keys to the people or offices entitled to use them, including proxy holders. If a key is compromised, a valid signature alone cannot establish who used it.
- The company records when and where the meeting took place and what business it considered. For each person entitled to notice, it keeps evidence of what it communicated and how. The evidence must show when the notice was sent, delivered or received, as the rule requires. Under Florida §607.0141(9), an electronic acknowledgement can prove receipt without proving that the notice received matches the notice sent. The company retains any consent required for the method of service or for short notice. It records the facts behind any waiver, omission or non-receipt. For the Florida board, it keeps signed waivers and records the timing and grounds of any objection and any subsequent assent. An accepted time source supports notice and deadline checks.
- The minutes name the chair and give the appointed time, the start of business and details of any requisition or adjournment. The attendance record shows who was present when business began and at each vote, how they attended and whom they represented. It identifies the shares represented and gives each person's arrival and departure times. The complete voting record includes the signed votes, proxies, abstentions and any changes or revocations. It gives the voting method and identifies who demanded any poll and when. The minutes show when voting opened and closed, what the chair declared and when. For each voting instruction, proxy and supporting document, the company records the time and place of receipt and of any required deposit.

The verifier checks notice against the specification and the meeting as held, tests quorum at the required times and repeats each tally. If two accounts of the meeting fit the record but give different answers under the same rules, the record is incomplete. The register keeper remains responsible for the eligibility record. Legal review remains responsible for the specification's correspondence to the governing documents. A reproducible count preserves those responsibilities and makes their inputs inspectable.

Retention matters as much as identification. A hash can identify a resolution that nobody can retrieve. Independent reconstruction requires the governing text, the specification and its interpreter. The reviewer also needs the motion and the records of authority, eligibility, notice, attendance and voting. [Programmable Institutions §6.2](https://research.momentum.inc/papers/programmable-institutions.html#retained-evidence) distinguishes successful reconstruction from missing material, unavailable keys, and restricted disclosure.

## Reuse legal review where the rule stays fixed

Governance automation draws on established methods. Process calculi and workflow models describe dependencies. Rules-as-code languages such as Catala make legal rules executable. Ricardian contracts and smart legal contract templates connect machine-readable parameters to controlling prose. Delaware permits distributed electronic databases for stock ledgers, subject to its recordkeeping and paper-conversion requirements. [Delaware General Corporation Law §224](https://delcode.delaware.gov/title8/c001/sc07/index.html#224).

The practical opportunity is to reuse a checked specification across decisions governed by the same instruments. Lawyers review the statutory defaults, the entity's documents, and their translation. An amendment triggers review of the changed specification. Each later action supplies its own current authority, facts, votes, and evidence.

The same legal analysis can serve hundreds of decisions while the relevant rules and their interpretation stay fixed. Fill both vacancies on the seven-seat board and two more directors can vote. Under Florida's default rule the quorum remains four. Decisions that require judgment still reach the responsible person. Whether the company gave the notice due for a particular meeting remains a question of fact. The resulting record states which rules applied, who approved, what they approved, and why the action could proceed.

## References

Clack, C. D., Bakshi, V. A., and Braine, L. (2016). “Smart Contract Templates: foundations, design landscape and research directions.” arXiv:1608.00771.

Grigg, I. (2004). “The Ricardian Contract.” *Proceedings of the First IEEE International Workshop on Electronic Contracting*.

Hoare, C. A. R. (1985). *Communicating Sequential Processes*. Prentice Hall.

Kiayias, A., and Lazos, P. (2022). “SoK: Blockchain Governance.” *Proceedings of the 4th ACM Conference on Advances in Financial Technologies*.

Merigoux, D., Chataing, N., and Protzenko, J. (2021). “Catala: A Programming Language for the Law.” *Proceedings of the ACM on Programming Languages*, 5(ICFP).

Milner, R. (1989). *Communication and Concurrency*. Prentice Hall.

van der Aalst, W. M. P. (1998). “The Application of Petri Nets to Workflow Management.” *Journal of Circuits, Systems and Computers*, 8(1), 21–66.
