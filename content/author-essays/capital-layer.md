# Capital as a Compliance Problem

A company raising capital must establish what it can issue, who can receive it, and which approvals and obligations the transaction creates. The capitalization table supplies the quantities and ownership records that those decisions use.

An issuance can activate securities, corporate, tax, and beneficial ownership requirements together. Investor screening and the source of funds add further questions. Each domain applies its own rules to the same transaction.

The useful unit of analysis is therefore the capital event. Its record identifies the action, the instrument or share class affected, the parties and the effective time. With those facts, the transaction terms and the applicable rules, the system can identify the required checks and preserve their results. Its first task is to make the underlying record exact.

## Start with the quantities

For each class, the table records authorised, issued and outstanding shares, reservations and individual holdings. Its arithmetic must agree at every update. Suppose a Delaware company has issued 80 of the 100 shares authorised for one class and holds 10 in treasury. The holdings outside treasury must add up to 70. Of the 20 unissued shares, 15 are already committed, leaving 5 for new commitments. Charge an option against its pool once, as the plan specifies. Record grants outside the plan separately.

Suppose the class is subject to US beneficial ownership reporting and all 70 shares count as outstanding for that purpose. One investor alone can exercise an option today to buy 4 of the 15 committed shares. Exercise immediately gives the investor sole power to vote the shares and to dispose of them. The investor has no other interest in the class. The right to acquire either power within 60 days makes the investor a beneficial owner before exercise. Under Rule 13d-3, that investor alone adds the 4 shares to the 70 outstanding. The holding is 4 out of 74, above the 5 per cent threshold in Rule 13d-1. Using the 100 authorised shares as the denominator would give 4 per cent. Parallel edits, transcription errors, and inconsistent conversion assumptions can therefore alter a legal determination.

The record should use exact units and declared rounding rules. Integer share counts remain integers. Store decimal prices and amounts at their specified precision. Carry fractions exactly until the terms call for rounding. Binary floating-point approximations should never silently determine a legal threshold.

Fully diluted shares also need a stated convention. One convention counts options and warrants at their full exercisable quantity. A convertible note or SAFE, a simple agreement for future equity, needs the conversion terms and inputs that determine its projected share count. A cap-based projection declares that assumption and retains the inputs used to calculate it.

A discount-only instrument before its pricing round may have no fixed share count. The record retains it as a contingent line outside the computed total until the relevant terms and inputs determine that quantity. This keeps a precise total from concealing an unresolved conversion.

These requirements draw on familiar methods. Bookkeeping reconciles quantities across accounts. Event sourcing derives the current position from retained events. The [Open Cap Table Format](https://open-cap-table-coalition.github.io/Open-Cap-Format-OCF/explainers/Architecture/) supplies instrument-specific transactions and structured conversion and vesting terms. The additional task is to connect each event to the institutional decisions it requires.

## Classify the instrument before accepting the action

Common shares, preferred shares, restricted stock, convertible notes, SAFEs, warrants, and options carry different terms. Issuing common shares and issuing a convertible note can activate different ownership, tax, and disclosure questions, even for the same investor.

The system needs a defined set of instrument types. Each type has its own fields, permitted actions, and compliance requirements. An instrument outside that set waits for classification. Accepting it under a default would leave the system without a defined account of which checks apply.

The same discipline governs the security's lifecycle. An active security may be eligible for transfer, subject to its other restrictions. A cancelled security has no active quantity to transfer. An expired option cannot proceed through the ordinary exercise path. For a convertible note, record the amount converted and any debt still outstanding.

A compiler can check that a handler covers every state of a security. With explicit cases and no default, adding a frozen state exposes every handler that omits it. A default branch can hide the omission. The handler's decision still needs to implement the governing terms correctly.

Vesting illustrates the difference between terms and a stored result. The vesting schedule can start on a different date from the grant. To calculate how many shares have vested by a given date, apply the schedule to the number granted. Allow for any cliff, instalments, service conditions, acceleration and rounding rules. A cached percentage must reconcile to that calculation. Event-based vesting also needs the evidence establishing its milestones. An amendment changes the governing terms through an authorized event that the history retains.

## Keep the history and the current position

A transfer log and a current ownership graph answer different questions. The log records events. The graph records the holdings derived from those events.

Suppose an operator records a transfer that never took place. Record the correction as a distinct reversal event linked to the original entry. An ordinary transfer in the opposite direction would look like new economic activity. Deleting the entry would remove the explanation for the intervening record.

The historical log retains both entries, their authority, and their effective times. Reconstruct the holdings from the effective time shown on the mistaken entry. If a later sale relied on that entry, check the seller's title again. A rescission or legal unwind likewise appears as a further event with its own basis. A correction to the record and a legal change to ownership require distinct evidence.

A search for cycles in the raw log can mistake a transfer and its correction for circular dealing. A current-position graph loses the timing of earlier movements. To test an ownership threshold, reconstruct the position at the relevant time under the rule that defines ownership. To trace a circular flow, follow the transfers in time order and distinguish them from corrections.

Each effective ownership entry needs an attributable basis. Arithmetic can then derive aggregate holdings from those entries. Control inference involves another question: whether voting arrangements, agreements, or conduct give someone effective control. The evidence and decision rule for that relation must remain distinct from the ownership calculation.

The US Office of Foreign Assets Control (OFAC) applies its 50 Percent Rule to both direct and indirect ownership. If blocked persons together own at least half of an entity, that entity is itself blocked. Suppose a blocked person owns half of A and A owns half of B. Both companies are blocked. Multiplying the two percentages would give 25 per cent and miss B. [OFAC FAQ 401](https://ofac.treasury.gov/faqs/401).

Start with the persons blocked on other grounds at the time in question. For each entity, add the direct stakes of its blocked owners, counting each stake once. Add every entity that reaches 50 per cent to the blocked set and repeat until no more qualify. The evidence must establish each holding, its effective dates and the sanctions then in force. A later sale that takes the blocked owners below half does not by itself release property already blocked.

A classifier can flag evidence of control through a voting agreement. Control alone does not block the company under the 50 Percent Rule. OFAC can designate the company on other grounds. If a blocked director signs for an unblocked company, a US person needs an exemption or authorisation to enter into that contract. [OFAC FAQ 398](https://ofac.treasury.gov/faqs/398).

## Preserve the rights behind the numbers

A percentage alone leaves important rights unspecified. Registered ownership, economic participation, votes, security interests, and rights to proceeds can belong to different people.

R holds 100 identified shares and the votes attached to them. Suppose B has a contractual right to 40 percent of the residual sale proceeds. A security interest gives C priority over the first 10 currency units. R takes the balance after C and B. On received proceeds of 100, those assumed terms allocate 10 to C, 36 to B, and 54 to R. R retains the shares and votes until an effective act changes those rights.

The example comes from [One Entity in Many Jurisdictions, “Rights, persons, and the action being considered”](https://research.momentum.inc/papers/one-entity-in-many-jurisdictions.html). It shows why the record must name each right's governing instrument, beneficiary, covered assets, quantity basis, priority, and effective period. B's proceeds entitlement supplies neither R's votes nor authority to instruct R's bank account.

Corporate actions must carry those distinctions forward. A stock split changes share units. A merger can replace a holding with shares and cash. For each right, the record must show whether it survives under its terms and, if so, which assets or proceeds it covers. Preserving a specified entitlement is a separate condition from preserving its market value.

A split therefore carries its ratio, record snapshot, effective time, and treatment of fractional positions. For a cash dividend, record the amount, currency, eligible holdings at the record date, payment date, funding route and rounding rule. An increase in authorised shares changes capacity when it takes effect. Record the increase for each class and the act that authorised it. Subsequent issuances change holdings and activate their own obligations.

[Admissible Obligation Transitions, “Corporate actions”](https://research.momentum.inc/papers/moxie/admissible-obligation-transitions.html) gives the formal action profile. It binds authority, times, affected positions, and exact quantity and obligation changes. If the only obstacle is a condition that can still be met, such as securing the funds, the action waits. An invalid action is refused. Neither decision commits the proposed change.

## Map each event to its evaluations

Instrument class and action determine the starting set of compliance questions. The proposed issuance then supplies the parties, amounts, jurisdiction, and other context needed to resolve them.

The following matrix is a representative design profile. A filled circle means the profile evaluates that domain for the event. An open circle means activation depends on the terms or circumstances. A dash means the event adds no separate evaluation in that column under this profile. An option exercise followed by a transfer calls for both rows. Apply the governing law to the facts to establish the legal requirements, thresholds and exemptions. The charter and the parties' agreements can impose further conditions.

| Instrument class | Action | Securities | Governance | Tax | Beneficial ownership | AML | Sanctions |
|---|---|---|---|---|---|---|---|
| Common or preferred shares | Issuance for new money | ● | ● | ● | ● | ● | ● |
| Convertible note or SAFE | Issuance for new money | ● | ● | ● | ○ | ● | ● |
| Warrant | Issuance | ● | ● | ○ | ○ | ○ | ● |
| Restricted stock | Grant | ● | ● | ● | ● | ○ | ● |
| Option | Grant | ● | ● | ○ | ○ | — | ● |
| Option | Exercise | ● | ○ | ● | ● | ● | ● |
| Convertible note or SAFE | Conversion | ● | ● | ● | ● | — | ● |
| Preferred shares | Conversion into common | ● | ○ | ○ | ● | — | ● |
| Shares, any class | Secondary transfer | ● | ○ | ● | ● | ● | ● |
| Shares, any class | Repurchase | ● | ● | ● | ● | ● | ● |
| Shares, any class | Increase in authorised shares | ○ | ● | ○ | — | — | — |

AML means anti-money-laundering review. A dash in that column assumes no funds move and any earlier checks remain sufficient. Additional funding can require a fresh review, as can a change of ownership without a payment.

If a company transfers restricted shares to an employee at grant, the employee owns the shares even while they remain subject to forfeiture. An option creates a right to acquire shares under its terms. As the disclosure example shows, that right can count towards beneficial ownership before exercise. Under section 83 of the US tax code, the transfer of shares for services occurs when the employee acquires beneficial ownership. That event date belongs in the record. A forfeiture condition that lapses with continued service does not postpone the transfer. For qualifying shares, the employee has 30 days after that transfer to file a section 83(b) election. If day 30 falls on a Saturday, Sunday or legal holiday, the deadline moves to the next business day. [IRS Revenue Procedure 2012-29](https://www.irs.gov/irb/2012-28_IRB#RP-2012-29).

The same distinction separates shares issued for new money from a convertible note. The note records a debt and the terms on which it can convert. When the company issues shares on conversion, the record links them to the amount converted and the checks required for the issue.

Counting conditional checks, seven of the first ten rows cover all six domains. The option grant and the two conversions omit only a separate AML review. The increase in authorised shares calls for a governance check and, where applicable, securities and tax checks.

## Approval, execution, and recording

Each required domain produces an attributable determination. Compliant, non-compliant, pending, exempt, and not applicable retain different meanings. Together, the records show which requirements applied, which decisions satisfied them, and what remains outstanding.

Before execution, the institution must establish which requirements apply and satisfy every condition due at that point. [One Entity in Many Jurisdictions](https://research.momentum.inc/papers/one-entity-in-many-jurisdictions.html) binds that question to the exact action and complete requirement set. Permission to hold a security does not automatically authorize its offer, pledge, transfer, or distribution of proceeds.

Some defects have a defined route to cure. Delaware law, for example, provides procedures for ratifying certain defective corporate acts and validating stock. For a defective share issue, the board's resolutions under section 204 must approve ratification. They must identify the act, the dates, the number and type of shares and the failure of authorisation. The company gives the required notices, obtains any necessary shareholder approval and files a certificate of validation where required. Once effective, ratification can cure the specified failure back to the date of issue. The next issue still needs its own authority. [Delaware General Corporation Law §204](https://delcode.delaware.gov/title8/c001/sc06/#204).

Other remediation can involve a rescission process, a late filing, or an amended tax return, under the applicable rules. The record must identify the remedy, its authority, and when it takes effect. The existence of a possible remedy cannot stand in for a satisfied condition.

Before acting, check which sanctions, exemptions and licences apply. A US bank must stop a prohibited payment. If a blocked person has an interest in the funds, the bank freezes them. If there is no blockable interest, it rejects the payment. OFAC can impose civil penalties under a strict-liability standard, including where the person lacked knowledge of the prohibition. [OFAC's account of its liability standard](https://ofac.treasury.gov/media/936221/download?inline=).

Consider a transfer after the effective date involving property blocked under 31 C.F.R. §594.201(a). If the transfer violates Part 594 or a measure issued under it, §594.202(a) makes it null and void. An OFAC licence or other authorisation removes this bar to validity or enforcement only to the extent its terms specify. Under §594.502, a licence must refer specifically to Part 594. A later licence or authorisation must expressly extend to past transactions and cover this transfer. Section 594.202(d) protects only the person with whom the property was held or maintained. The holder must satisfy OFAC's Director on three points. The transfer involved no wilful violation of Part 594 by the holder. The facts known or available to the holder gave no reasonable cause to know or suspect that the transfer required and lacked Part 594 authorisation. If a licence or authorisation purported to cover the transfer, the same test applies to how it was obtained. The specified grounds are misrepresentation of a third party, withholding of material facts or other fraud. The holder must have reported the full circumstances to OFAC promptly on discovering the violation or the absence of OFAC authority. The same requirement applies on discovering that a licence purporting to cover the transfer was obtained by any of those means. Filing the report supplies no evidence of the first two conditions. [31 C.F.R. §594.202(a), (c), and (d)](https://www.govinfo.gov/content/pkg/CFR-2025-title31-vol3/pdf/CFR-2025-title31-vol3-sec594-202.pdf).

Execution also needs current authority when the institution or provider acts. An approval recorded earlier retains its historical meaning after a relevant revocation. If the revocation covers the proposed use, the institution needs fresh authority to proceed. [Op](https://research.momentum.inc/papers/op.html) supplies the execution model for these checks and external outcomes.

Recording an event that already took legal effect is a distinct operation. The register needs the effective event, its authoritative evidence, and the time of recording. A reporting or recordkeeping defect can remain visible alongside that event. This distinction allows an accurate history while keeping the permission to initiate a new transaction subject to its own conditions.

The same separation applies to dividends and redemptions. The declaration of a cash dividend specifies what the company owes. The share terms and applicable law determine when a redemption payment falls due. An instruction tells the provider what to pay. The provider can confirm a posting without establishing final settlement or receipt by the beneficiary. A partial payment leaves the remaining obligation in the record. Refusal or expiry of an execution request does not itself discharge that obligation.

## Apply the same discipline to a fund

Consider a fund whose partnership agreement allows it to call capital in instalments. A limited partner commits 100 currency units when the fund accepts the subscription. Each capital call states how much the partner must pay and when.

The administrator can use three related state machines. The fundraising round moves from draft to active to closed. The subscription record tracks the application through acceptance or rejection and accounts separately for payments and refunds. Each call can be outstanding, partly paid, paid in full or cancelled under the agreement.

On the first call the fund asks for 30 and receives 20. The partner still owes 10 on that call. The other 70 remains uncalled. Record a refund separately, with its effect on the amount the fund can call again under the agreement. Closing the round leaves the records needed to administer outstanding duties.

Before issuing or transferring a new type of instrument, the operator defines its fields, permitted actions and the checks each action requires. Taking custody is itself an action. If custody must begin before classification, the custodian needs authority for that limited purpose and must meet every condition for it. Keep the classification open and suspend actions that depend on it. A default class would conceal the missing decision.

The capital record then gives an investor or examiner a usable account of the transaction. It identifies the quantities before and after it, the rights affected, the approvals, and the resulting obligations. Exact accounting and complete history make those determinations checkable. Their legal correctness continues to depend on the governing rules, authoritative acts, and evidence the record identifies.
