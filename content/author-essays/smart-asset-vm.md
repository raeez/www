# The Asset Virtual Machine

A share transfer brings several decisions together. The company registering the transfer checks the seller's title or authority to act for the holder, the buyer's eligibility and the approvals the rules require. Those decisions depend on a particular jurisdiction, time, and body of evidence.

The share's record should carry that context. An asset program can identify the required checks, request decisions from the responsible institutions, and retain their answers. Each later action then adds its own evidence to the asset's history.

Consider an issuance followed, six months later, by a transfer. The issuance may require board authorisation, shareholder approval, an exemption from registration under securities law, investor screening and tax determinations. Suppose the terms require the company to approve each new holder. When the board authorised the issue, it had yet to consider this buyer. The transfer needs its own decision.

## Carrying the checks with the asset

Token standards already make restrictions part of ordinary transfers. ERC-1400 describes transfer status codes, while ERC-1404 defines functions for detecting and explaining restrictions. ERC-3643 connects ordinary transfers to an identity registry and a compliance contract. The issuer can choose a bespoke or a modular contract. These mechanisms give the contract a defined place to check eligibility. [ERC-1400](https://github.com/SecurityTokenStandard/EIP-Spec/blob/master/eip/eip-1400.md), [ERC-1404](https://github.com/ethereum/EIPs/issues/1404), [ERC-3643](https://ercs.ethereum.org/ERCS/erc-3643).

An asset virtual machine extends this approach to the record of a decision. An interpreter runs the asset's programs. Here it must record the exact question, the governing program, the evidence used, and the answer. Its execution rules must also cover rejection, a missing approval, and a failed run.

Metering limits computation when the machine enforces a budget. A hash function gives a record a short identifier called a digest. Linking each subsequent record to its predecessor's digest lets an examiner check the history against a digest kept independently. Complete mediation routes every protected action through the checks that govern it. The design question is how to combine these mechanisms around an asset whose legal and operational authority remains with identified institutions.

The issuance program reads the relevant compliance records and the machine issues a receipt tied to the asset. That receipt identifies the issuer, recipients, jurisdiction, evaluation time, governing programs, and evidence. When the transfer program runs, the machine issues another receipt for the new context. A receiving institution can inspect both decisions and determine which evidence its own rules accept.

The asset's declared requirements must accurately represent the applicable rules. A digest identifies the program named in a receipt. The institution still needs a sound translation from the governing instruments into that program.

## Keeping the decisions distinct

A compliance record can distinguish compliant, pending, exempt, not applicable, and non-compliant. Those distinctions matter to an examiner. An exemption names a legal basis and scope. A finding of non-applicability answers whether a requirement reaches the action. Pending records an unresolved question.

The execution boundary needs a separate decision about the proposed action. In [Op, “Asset programs in an embedded virtual machine”](https://research.momentum.inc/papers/op.html), that decision has three forms: admit, reject, or pending. Admission binds evidence to the exact action, while rejection carries a reason and its evidence. A pending result records what the suspended request must await.

If a required check rules out the transfer, the runtime rejects it and retains any unanswered questions. Otherwise, an unresolved question about scope or compliance keeps the transfer pending. An exemption can satisfy its named requirement when the exemption's conditions hold. Non-applicability requires an attributable scope determination. These records remain available after the runtime decides whether the complete action can proceed.

This also separates a declared right from permission to exercise it. The right to the proceeds of a sale, registered title, voting power and authority to instruct a custodian can belong to different people. The governing instrument and current authority determine what each person may do. [One Entity in Many Jurisdictions](https://research.momentum.inc/papers/one-entity-in-many-jurisdictions.html) develops that distinction for a particular holder, right and proposed act.

## The institution controls the write

The asset program proposes a change. The surrounding institutional runtime, called the parent runtime, controls every durable business write.

A transfer program can calculate a quantity, assemble evidence, and request an ownership update. The parent checks the request against its admission evidence, affected parties, sanctions snapshot, asset authority, and current record. It also checks the declared response if an external effect later needs correction. The parent consumes the request once. It either commits the change and issues a receipt or records the refusal in a failure receipt.

The same boundary applies to program storage that affects the durable business record. Temporary computation can prepare a result. A durable change must pass through the parent. Otherwise, an asset could alter the facts against which its own transfer is assessed.

A gate is a program that checks a condition of the proposed action. The asset's declared record binds the digests of its gate programs. The parent runs discretionary business logic only after every required gate admits the action. A gate reads the relevant records and returns its decision. It cannot change those records to obtain a favourable answer. The business program's receipt binds the gate receipts for that invocation, so an examiner can check their order and correspondence.

Authority can change between preparation and use. Before a program resumes, the parent applies the relevant policy changes and revocations. The dispatch service checks authority and sanctions when it selects a payment request and again when it sends it. If authority must hold at payment, the provider must check it as it pays or hold a transaction-specific authorisation valid through payment. A local reservation cannot prolong a revoked authority. Op's [execution model](https://research.momentum.inc/papers/op.html) specifies these separate uses.

## A request can remain unfinished

A program can compute a coupon or redemption and ask the parent to submit a payment request. The provider can make the payment even if its reply never reaches the institution. Dispatch, provider acceptance, legal finality, and beneficiary receipt are separate facts.

At dispatch the parent saves the program's state under the request identifier. The parent authenticates a provider outcome and binds it to the original request before the asset program consumes it. One durable transaction marks the reply as used and advances the program only if the saved state still has the expected version. A duplicate cannot advance that version twice. A callback about another payment supplies no result for this one. An unsigned message or an expired local timer supplies no provider outcome.

If a provider pays part of a redemption, the record retains the amount paid and the unpaid balance. Suppose the holder's bank credits 100 of the 125 units due, leaving 25 outstanding under the terms of the share. The parent keeps the 25 reserved while the provider could still pay them. An authorised retry uses the original instruction and idempotency key, and the provider must prevent duplicate payment for as long as copies can arrive. A new instruction for 25 needs fresh authority and proof that the provider paid exactly 100 and cannot pay more under the original instruction. A provider's refusal to pay leaves the holder's claim subject to the terms of the redemption.

Correction adds another event. In Op, a refund is a new payment initiated by the recipient. A provider reversal, a legal unwind, and compensation each need their own authority and evidence. Compensation can restore a specified business condition when its contract and outcome establish that condition. It preserves the original event in the history. Op's [provider and reversal models](https://research.momentum.inc/papers/op.html) keep these outcomes separate.

## Bounding an active run

The runtime must be able to stop a program caught in an endless loop. It sets an allowance for the run and issues a failure receipt if the next step would exceed it.

Gas is an accounting unit for that allowance. Suppose a run has a finite budget $G\geq 0$, and every charged step costs at least a fixed $c>0$. The budget cannot increase during that run. After $n$ charged steps the run has spent at least $nc$, so $nc\leq G$. It can take at most $\lfloor G/c\rfloor$ charged steps. A budget of 10,000,000 with a minimum charge of 2 therefore permits at most 5,000,000 charged steps.

Reaching a receipt requires more than counting those steps. The runtime must make local progress, bound any uncharged administrative work, and reserve enough resources to record termination. It must also bound the work within each step. A single call to the host for validation could otherwise occupy the machine indefinitely. When a program needs an external reply, the runtime suspends it and releases the machine.

An illustrative schedule shows how computation and institutional work can share a meter:

| Operation | Illustrative gas charge |
|---|---:|
| Stack, arithmetic, memory, jump | 2–8 |
| Hash | 30 |
| Storage read | 200 |
| Log entry | 375 |
| Procedure call | 700 |
| Merkle proof verification | 1,000 |
| Signature verification | 3,000 |
| Storage change, before its request charge | 5,000 |
| Compliance read | 10,000 |
| Zero-knowledge proof verification | 50,000 |
| Institutional write request | 100,000 |

Some charges represent machine work, while others price a request for institutional evaluation. A durable storage change incurs both its operation charge and the institutional write request charge. The combined charge accounts for the parent's evaluation and the storage work. At 105,000 per change, a budget of 5,000,000 allows at most 47 changes. They cost 4,935,000 and a forty-eighth brings the total to 5,040,000. The charge for verifying a zero-knowledge proof is five times that for a compliance read and half that for a write request.

The meter supplies a useful one-sided inference. Under this schedule, a total below 10,000 excludes a compliance read or institutional write request. A total below 100,000 excludes an institutional write request. A larger total does not identify what ran. Before other charges, 5,000,000 could cover 500 compliance reads, 25,000 storage reads or 50 institutional write requests. The receipt identifies the checks and requests the program actually made.

The bound applies to each active run. A suspended program can resume with a new budget. Repeated authorised resumptions can continue indefinitely, and a step bound supplies no wall-clock deadline for a provider or approval process.

## Evidence that another party can check

Every run needs a receipt, including a rejection, trap, resource exhaustion, or suspension. A successful run records the checks and requested changes. A failed run records where it stopped and why.

The receipt binds the program digest, caller, action context, evaluation time and sequence number. It retains the compliance questions and answers, evidence digests, proposed changes, outcomes, and resource use. Each committed storage change has a before-and-after record, and log entries remain in the receipt. Each successor receipt includes its predecessor's digest. The digest of the latest receipt is the head of the chain.

A hash chain allows an examiner to detect changes beneath a known head, assuming the hash function resists collisions. The examiner hashes the receipts in their agreed encoding and checks each link up to that head. To attribute a signed receipt to the operator, the examiner verifies its signature with the operator's authenticated public key. Attribution assumes a secure signature scheme and the operator's exclusive control of the signing key. The examiner also needs a head held outside the operator's control. A counterparty, registry, or public log can retain that commitment.

Without such a commitment, an operator can present a different, internally consistent chain. Receipts after the latest external commitment also remain outside its protection. Suppose every receipt enters the same append-only chain at the moment of issue. If a registry records the current head at hourly intervals, its next entry covers all receipts issued since the last. Each receipt therefore waits at most an hour for that protection. The number waiting depends on how many receipts the machine issues between commitments.

Did the recorded answer follow from the program and the evidence? Independent replay requires the same initial state, program, inputs, governing rules, authority records and order of admitted evidence. Replay follows the same deterministic rules. For a payment it uses the provider's recorded answer without sending another instruction. The verifier recomputes the results and compares the receipts. Op's [replay construction](https://research.momentum.inc/papers/op.html) states the deterministic and cryptographic premises for that check.

The source evidence retains its own authority requirements. A receipt can identify the sanctions list or filing used in a decision. Its provenance and legal status still determine whether the institution could rely on it.

Before releasing the purchase price, a buyer can require a signed transfer receipt and an independently held head. The buyer verifies the signature, then hashes that receipt and each successor in turn. If every link checks out and the last digest matches the head, that history includes the signed transfer record. Execution checks establish the record's conformity to the program. Every route to a change of ownership must commit the change and its receipt in a single transaction. An event performed through an unmonitored path can leave the existing chain intact.

## Waiting for approval

A board vote or regulatory approval can take days. The program suspends with a receipt naming the required approvers, threshold, deadline, and action they would authorise. Approvals bind to that request.

Once the approvals meet the threshold and the timing rule, the runtime can resume the saved computation with current authority and evidence checks. An approval deadline can instead close the approval request under its governing policy. Recording that expiry requires the relevant clock event and an operating service to process it.

If a provider misses a deadline, the parent can record the delay or request cancellation where the rules allow. The program still needs an authenticated provider outcome to resume. Silence cannot establish that an external payment failed, succeeded, or became safe to repeat.

The share's history can then answer concrete questions. It identifies the issuance authority, the evidence used for a later transfer and the reason for a refusal. The holder, institution and examiner can consult the same record, each within its authority. If the record ends with a dispatch receipt for the remaining 25, the examiner knows which instruction to trace. The holder's bank can confirm whether it credited the account.
