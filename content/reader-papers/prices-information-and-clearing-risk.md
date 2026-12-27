# Prices, Information, and Clearing Risk

## Abstract

A payment of 100 is due before securities worth 80 can produce cash. With only 20 available, the payment has an 80 funding gap. This article examines what joint prices and independent observations establish, how trading incentives and liquidation affect risk, and when payments require cash. The constructions provide exact identification, allocation, finite-state, and funding results under stated assumptions. They also identify incompatible quotes, hidden interactions, unstable responses, and unfunded continuations. Physical calibration, current authority, and provider performance require their own evidence.

## 1 A payment before the proceeds arrive

A clearing participant owes 100 at time 1, holds cash of 20, and receives 80 from securities at time 2. The time-1 gap remains 80, even if the later receipt is certain. This example appears in *Central Counterparty Risk in Automated Markets*, §6.1, Example 6.7 \[[5](#ref-ccp){style="overflow-wrap:anywhere;hyphens:none"}\].

*Market liquidity* concerns trading without a large price change. *Funding liquidity* concerns obtaining the required settlement asset by the time payment is due. A liquid market can still deliver proceeds too late. A solvent position can therefore fail a particular payment schedule.

A claim specifies a right or obligation and the conditions determining its outcome. Its acquisition price, calculated payoff, and actual performance answer different questions. *The Claim as Primitive*, §§2--3, separates the calculated value from the amount owed and the evidence of its discharge \[[2](#ref-claim){style="overflow-wrap:anywhere;hyphens:none"}\]. Here *clearing* means computing obligations within a clearing book. Sending an instruction and receiving the resulting payment remain distinct events.

Permission also affects the relevant demand. In *One Entity in Many Jurisdictions*, §7, a one-unit second-price auction uses funded bids \[[1](#ref-entity){style="overflow-wrap:anywhere;hyphens:none"}\]. Bids of 100, 80, and 30 give a price of 80. Removing the bidder at 30 leaves that price unchanged. Removing the bidder at 80 instead reduces it to 30.

An additional permitted investor class supplies extra demand only through funded participation. The comparison fixes the auction and other buyer inputs. It does not predict the net price effect of adding a jurisdiction.

## 2 What a joint price reveals

The auction example concerns how participation changes a price. A joint-event market raises a different question: what does its price reveal about dependence?

Two binary events have four possible joint outcomes. Unless one event is certain or impossible, their individual success probabilities leave their dependence unspecified. A *parlay* pays on their joint success. Its probability, together with the two individual probabilities, determines the four outcome probabilities.

Write these four probabilities as $q_{++},q_{+-},q_{-+},q_{--}.$ Each sign records one event's outcome. When every cell is positive, the pair has an exact representation with two individual parameters and one interaction parameter: $$J^{\mathrm{eff}}=\frac14\log \frac{q_{++}q_{--}}{q_{+-}q_{-+}}.$$

The logarithm is natural. Each event's conditional odds of success depend on its individual parameter and on $J^{\mathrm{eff}},$ which describes the pair's effective association. This is the two-event inversion in *Parlay Identification of Ising Couplings*, §3.1, Theorem 3.1 \[[3](#ref-parlay){style="overflow-wrap:anywhere;hyphens:none"}\]. A probability table with a zero cell lies on the boundary, outside this finite-parameter representation.

A coherent price system supplies a *pricing law*, denoted $Q.$ For unit payoffs at a common date, each probability under $Q$ is the claim price divided by the price of a sure unit. A *physical law*, denoted $P,$ describes how outcomes actually occur. The inversion can identify the pair law $Q$ exactly without establishing $Q=P.$ Outcome observations and an explicit calibration model must support that additional connection.

The distinction between pricing and physical laws also applies to price sensitivity. A market's *curvature* records how its marginal prices change with inventory. Let $x_i$ be the outstanding quantity of a claim paying one unit in outcome $i$ alone. For the cost $b\log\sum_i e^{x_i/b},$ curvature equals payoff covariance divided by its positive liquidity parameter $b$. Covariance measures joint variation under a specified law. Here that law is the venue's implied pricing law.

*The Claim as Primitive*, §H.6, Proposition H.20, proves this identity for its log-partition class \[[2](#ref-claim){style="overflow-wrap:anywhere;hyphens:none"}\]. An arbitrary trading curve does not reveal physical covariance.

### 2.1 An interaction created by a shared neighbour

An *Ising model* represents binary outcomes by individual terms and direct pair interactions in their log probabilities. Averaging over other events can change the interaction seen in one pair.

Take three events in a chain. Set all individual terms to zero, both neighbouring interactions to $0.3$, and the direct endpoint interaction to zero. Averaging over the middle event gives $$J^{\mathrm{eff}}=\tfrac12\log\cosh(0.6)\approx0.08507.$$ Both endpoint success probabilities are one half. Their positive effective interaction comes entirely through the middle event.

More independent observations of that endpoint pair estimate its effective interaction more precisely. That estimate does not converge to the zero direct interaction. This is Example 4.3 of *Parlay Identification of Ising Couplings* \[[3](#ref-parlay){style="overflow-wrap:anywhere;hyphens:none"}\].

Proposition 4.1 supplies a sharp bound on this mediated contribution. Let $U$ and $V$ be the sums of absolute interactions connecting each endpoint to the remaining events. The difference between effective and direct interaction has magnitude at most $$\frac12\log\frac{\cosh(U+V)}{\cosh(U-V)}.$$ The remaining network can have arbitrary finite interactions. One unbiased intervening event attains the bound. Using it to bound the direct interaction requires independent evidence for $U$ and $V$.

Section 5.1 shows how to recover the direct interactions of a pairwise Ising model from its full joint law when every outcome has positive probability. On a known tree, positive, consistent singleton and edge probabilities suffice.

### 2.2 Consistent pairs can form an impossible collection

Even positive pair tables need not fit one joint law. Set the means of three spins $x_1,x_2,x_3\in\{-1,1\}$ to zero and every pair moment to $-2/5.$ Each pair then has positive cells $(3,7,7,3)/20$. The proposed covariance matrix has positive eigenvalues $1/5,7/5,7/5.$

Nevertheless, every three-spin outcome satisfies $$x_1x_2+x_1x_3+x_2x_3\geq-1.$$ The proposed pair moments require an expectation of $-6/5,$ which is impossible. Thus *positive semidefiniteness*, meaning nonnegative variance for every linear combination, is necessary but insufficient for binary joint compatibility.

The exact compatibility test assigns nonnegative probabilities to all complete outcomes and checks the requested moments. In this example, the sum of the pair moments must rise by at least $1/5$, so at least one must rise by $1/15$ or more. Uniform probability on the six nonconstant outcomes attains this bound, giving pair moments $-1/3.$ These results appear in §3.2, Proposition 3.4 and its following counterexample \[[3](#ref-parlay){style="overflow-wrap:anywhere;hyphens:none"}\].

## 3 Buying observations with a checkable allocation

Each observation used to estimate dependence must identify its events, resolution rule, round, and population. Ten thousand contracts on one resolution still supply one round. The fixed-law estimates require independent rounds with the same pair law. Missing outcomes or changing selection can invalidate that premise.

Near an empty cell, the interaction estimate can become arbitrarily large in magnitude. Section 6 of *Parlay Identification of Ising Couplings* therefore retains a cell confidence set when an empirical cell is empty \[[3](#ref-parlay){style="overflow-wrap:anywhere;hyphens:none"}\]. Adding artificial counts gives a separately labelled regularised estimate. It does not create an unregularised finite estimate or remove uncertainty.

For changing laws, Section 7 combines sampling error with a separately supported bound on full-cell drift across each declared observation window. Simultaneous coverage over the declared windows permits selection after observing the data. A bound on interaction drift alone is insufficient because changing individual probabilities can create pooled association. Rounding interval endpoints outwards preserves the resulting coverage statement without proving its sampling or drift premises.

Observation bundles can reduce acquisition cost. Each modelled variance term equals its coefficient divided by its effective observation count. Suppose three estimates have positive variance coefficients $(1,3,9)$. A separate observation costs one unit, while a bundle observing all three costs two.

With budget 600, buy 240 bundles and 120 extra observations of the third quantity. The counts are $(240,240,360),$ and the sum of variance terms is $$\frac1{240}+\frac3{240}+\frac9{360}=\frac1{24}.$$ Buying only 300 bundles gives the larger value $13/300.$ This is the worked allocation in §6.5.1 \[[3](#ref-parlay){style="overflow-wrap:anywhere;hyphens:none"}\].

The general construction uses finitely many coefficient scenarios and observation bundles. With a positive budget and fractional purchases, it minimises the worst scenario's sum of coefficients divided by their effective counts. Bundle costs are positive, all coefficients are positive, and every estimated quantity has some available observation. Counts come from a declared incidence matrix, which records what each purchase observes.

Theorem 6.10 gives an attained *dual*: a maximisation whose value supplies an exact lower bound matching the purchase problem's optimum. It assigns nonnegative values to observed quantities, constrained by every bundle's cost. It also chooses a weighted average of the coefficient scenarios. The optimal effective counts are unique, though different purchase plans can produce them.

Proposition 6.11 checks a proposed allocation using its purchases, worst-scenario weights, and marginal-value inequalities. Purchased bundles meet the cost inequality with equality, while every unused bundle must also satisfy the inequality. Rational inputs and a rational witness permit exact checks. In the example, values $(1/4,3/4,1)$ certify the optimum $1/24.$

This objective sums individual variance terms. Correlated errors in a combined estimator require a different loss calculation.

Continuous purchases also differ from whole observations. Proposition 6.13 gives a rounding bound with an explicit budget reserve. The reserve is the cost of buying one bundle of each type used by the continuous optimum. If the budget exceeds the reserve, scaling the purchases to the remaining budget and rounding each up gives a feasible approximation. Learning the coefficients while choosing observations retains a separate adaptive-inference obligation.

## 4 A price signal changes trading incentives

Using a report to control another market creates a separate incentive question. A strictly proper score makes truthful reporting uniquely optimal for a reporter who maximises the expected score. Coupling the report to another market can create an additional payoff. The complete incentive calculation must include the reporter's positions there.

*One-Way Coupling of Prediction Markets to Automated Market Makers*, §2, characterises truthful reporting along the report-driven path \[[4](#ref-coupling){style="overflow-wrap:anywhere;hyphens:none"}\]. Assume fixed reserves, a differentiable strictly proper score, and an outcome-independent transfer differentiable along the path. Truthfulness for every belief in $(0,1)$ then requires a constant transfer along the path. A one-way construction satisfies this condition.

External holdings still matter. Section 5 studies a logarithmic score held to resolution, an unchanged outcome law, and expected payoff in a common unit and horizon. It bounds reporting distortion using the aggregate outside payoff's range and sensitivity, relative to scoring liquidity. Splitting one beneficial owner's positions across accounts does not split that economic exposure.

Long trading sequences require cumulative accounting. On a finite directed graph, let each state record the economically relevant inventory and control. Each edge $(u,v)$ has a declared gain weight $w(u,v).$ A *potential* assigns a number $\phi(u)$ to each state such that $$w(u,v)\leq\phi(u)-\phi(v).$$ Summing along a closed path cancels the potential differences. Every cycle therefore has nonpositive total weight.

Proposition 8.4 also proves the converse: nonpositive cycles admit such a potential. The least nonnegative potential is the maximum path weight starting at each state, including the empty path. Simple paths suffice because removing a cycle cannot reduce that weight.

The retained-fee application weights edges by logarithmic cash reserve loss. These weights do not represent cash profit per trade. Each trade holds its exponent $g$ fixed and preserves $MB^g$ before fees, where $M$ is the cash reserve and $B$ the inventory. The fee is $f$ times the absolute gross cash movement. Assume $0\leq f<1.$

When $f\geq1-g_\ell/g_h$, immediate retention of fees prevents a fall in cash reserves over any finite sequence that restores inventory. The admitted reserve exponents obey $0<g_\ell\leq g\leq g_h,$ reserves stay positive, and no external reserve flows occur. A different fee route requires its own accounting.

##### A funded signal adjustment.

In Section 8, a sponsor funds control changes through an account whose uncommitted cash must remain nonnegative. Transfers are exact and atomic, with no fees or external reserve flows. In its worked example, reference inventory and cash scale are both 100. At inventory $B$ and control $g,$ the cash reserve is $M=100(B/100)^{-g}.$ The control ranges from $0.8$ to $1.2,$ and log inventory stays within $0.2$ of its reference.

Buy inventory down from 100 to $100e^{-0.1}$ at control $0.8,$ then change the control to $1.2.$ The required sponsor deposit is $100(e^{0.12}-e^{0.08}),$ approximately $4.42098.$ Selling back and restoring the control gives the trader a net gain of exactly that amount. A sponsor balance of 5 funds one cycle but cannot fund a second identical cycle without replenishment.

Theorem 8.3 bounds aggregate trader cash gain by the initial sponsor balance when inventory and control close. Restoring the sponsor account too gives zero aggregate gain. Pending commitments and admitted changes between funding modes must enter any broader state model. The complete cross-mode potential construction remains open.

## 5 Liquidation changes subsequent risk

Clearing risk adds the effect of losses and liquidation on the resources available for settlement.

*Expected Shortfall* is the average loss in a specified worst fraction of a loss distribution. Computing it requires a loss law and a horizon. The covariance matrix gives the variance of a linear loss as a quadratic form. Under a single joint elliptical law with finite covariance, the centred linear projections share the same distributional shape after rescaling. Their Expected Shortfall is therefore their standard deviation times a common tail factor.

A digital payoff pays a specified amount if a condition holds. For general digital payoffs, the full joint law matters. The full portfolio calculation must count each hedge once \[[5](#ref-ccp){style="overflow-wrap:anywhere;hyphens:none"}, §3\].

The physical-risk construction uses a common uncertainty set of candidate outcome laws. Its coverage of the actual law requires separate evidence. A certified numerical optimisation gap bounds the error in the specified objective value. It does not establish that coverage. These distinctions govern the entropy-clearing and physical-risk certificates in §4 of *Central Counterparty Risk in Automated Markets* \[[5](#ref-ccp){style="overflow-wrap:anywhere;hyphens:none"}\].

For fixed losses, the waterfall draws on disjoint funded resources in a declared priority order before reducing any unpaid profit claims. Theorem 6.12 gives a unique allocation and an exact condition for eliminating the book's residual. Reducing an unpaid profit claim reduces the obligation without supplying new cash. Netting also requires the applicable legal right \[[5](#ref-ccp){style="overflow-wrap:anywhere;hyphens:none"}, §6\].

Settlement timing changes who carries risk. Delivery against payment eliminates principal risk when the transfer of title is final if and only if payment is final. If title transfers at the trade and cash is netted later, the seller or guarantor bears the risk of the buyer's default until final payment. Each product therefore declares its settlement stance. In this arrangement a consumer account is prefunded, with the buyer's cash reserved at the trade. Institutional members can use guaranteed net settlement, with collateralised debit caps and liquidity sized to the largest failures.

The full waterfall requires interposition by the central counterparty. At the cut-off, the book's net debits and credits balance in each currency. Only net amounts move, with pay-ins collected and any shortfall covered before pay-outs. A covered member's own resources meet its shortfall first. Surviving members' margin and customer assets never fund another's default.

Here a cut-off names a time in a business centre and requires a certified clock. A block count does not supply that clock \[[5](#ref-ccp){style="overflow-wrap:anywhere;hyphens:none"}, §6\].

### 5.1 A certificate across changing liquidation regimes

A sale can lower prices, trigger another funding requirement, and cause further sales. The causal response matrix bounds those additional sales. It uses holdings, funding responses, price impact, and common units. A correlation matrix does not supply these causal inputs.

When rules or funding conditions change, the system moves between regimes on a finite directed graph. Proposition 8.9 bounds newly dispatched sales using the admitted transition matrix plus a separate change in the liquidation target. A contraction shrinks the inherited response at each step, while bounds on target changes bound the increments. The proposition's lifetime bound assumes summable target-change bounds and is independent of the inventory cap \[[5](#ref-ccp){style="overflow-wrap:anywhere;hyphens:none"}, §8.2\].

Testing each regime alone is insufficient because alternating responses can amplify one another. Theorem 8.13 treats finite regime graphs with nonnegative response matrices. It characterises uniform exponential decay of every admitted matrix product, called strict exponential stability. Each regime measures response size with a norm. This norm is the maximum of finitely many nonnegative weighted sums of absolute coordinates.

Every admitted transition must contract between the corresponding norms. Such norms exist exactly under strict exponential stability. Rational matrices then admit rational certificates. Failure to find one chosen shape of norm is inconclusive.

### 5.2 Averaging and retained cash floors

Passive averaging can slow an unstable response while leaving it unstable. Each first-order averaging stage adjusts towards its input over a specified positive time scale. An equilibrium keeps every stage's value constant. Proposition 9.6 examines a positive common equilibrium value with frozen coefficients. Write $\rho$ for its feedback gain. A finite cascade of these stages has one positive real growth rate whenever $\rho>1$ \[[5](#ref-ccp){style="overflow-wrap:anywhere;hyphens:none"}, §9.1\].

For a constructed illustration, take $\rho=1.21$ and two stages with unit time constants. The characteristic equation $(1+s)^2-1.21=0$ gives rates $0.1$ and $-2.1.$ Doubling both time constants reduces the positive rate to $0.05$. It remains positive.

This establishes local instability of the stated positive equilibrium. A collapse forecast additionally requires selection of the declining branch and the assumptions on price and liquidity in Theorem 9.10. Continuation across the critical impasse, where the equation for the instantaneous withdrawal rate becomes singular, remains a separate question.

Settlement discipline can remove one specific feedback channel. The model requires an eligible settlement asset whose price is independent of locked pool liquidity. It excludes pool shares and the hub asset from collateral and prohibits clearing-induced liquidity withdrawals. Denomination alone does not satisfy that behavioural condition \[[5](#ref-ccp){style="overflow-wrap:anywhere;hyphens:none"}, §11.1\].

Theorem 11.10 separately bounds the insurance fund's remaining settlement cash tranche when the fund draws on it first. The shortfall must fit within that tranche, and collected fees must be nonnegative. Before any buyback, post-draw cash equals prior tranche cash minus the shortfall plus paid fees, whatever the next hub price. With the hub holding fixed, the fund's expected value does not fall if the conditional mean of the next marked hub price is at least the current mark and expected fees cover expected shortfalls. Any buyback consumes actual cash and must leave enough to meet the funding requirement after each possible fill. The floor calculation must count that expenditure exactly once.

## 6 The cash required to finish

The remaining question is how much initial cash supports a policy that completes every represented outcome. Appendix C of *Central Counterparty Risk in Automated Markets* models a finite acyclic graph of observable states and permitted actions \[[5](#ref-ccp){style="overflow-wrap:anywhere;hyphens:none"}\]. Each action records its immediate debit, retained cash floor, possible next observations, later cash changes, and remaining debts. A policy chooses an action using only observations already available.

Theorem C.4 computes the exact initial cash needed to complete every represented outcome. It works backward from terminal obligations. At each state, one permitted action must fund every successor still possible when chosen. The calculation then selects the least demanding such action. Choosing separately after learning a future outcome can understate the requirement.

##### Borrowing includes repayment.

Example C.10 permits a facility draw of 60 before a payment of 100. Repayment of 65 follows a separate receipt of 65. The least initial cash is 40:

  Event               Available cash
  ----------------- ----------------
  Initial balance                 40
  Draw 60                        100
  Pay 100                          0
  Receive 65                      65
  Repay 65                         0

Removing the later receipt raises this borrowing route's requirement to 105. If the graph permits a cash-only route, its requirement of 100 is preferable. Including facility failure as a possible branch also raises the original plan's root requirement to 100. A promised draw must satisfy its specified availability and receipt conditions.

An independent reserve of 30 raises the first plan's total to 70, leaving 30 at completion. Do not add a reserve again when the graph's floors already include it. By Lemma C.6, the least initial cash and the final net change suffice to combine fixed cash paths. Paying 100 before receiving 100 requires initial cash of 100. Reversing those events requires zero. Both paths have the same final cash change.

Several currencies or restricted assets require separate balances. Proposition C.7 computes the exact minimal resource vectors, each with a completing strategy, under fixed componentwise action eligibility. This finite frontier can have $2^n$ incomparable vectors after $n$ decisions, even with only two resources. Conversion requires an admitted action with its own rate, limits, timing, and authority. Finite enumeration does not establish an efficient compact representation.

Durable execution must preserve the same cash and obligation identities after retries, interruptions, and returns. The correspondence in Proposition C.14 concerns one settlement authority and integral amounts in one asset. Updates must commit in an order equivalent to sequential execution. The correspondence assumes that provider records identify each transfer, amount and outcome correctly, and that permissions and resource bindings remain current. Storage must preserve committed transactions after restart and resist operator rollback to an earlier state.

A matched return restores cash and reopens the obligation for the amount returned, which must be paid again before the next step. A repeated receipt supplies no second cash inflow. These external premises determine whether the mathematical continuation describes an actual payment process.

## 7 Technical reading map

- *One Entity in Many Jurisdictions*, §7: "Admissibility-conditioned pricing" and "Exact accession comparison for the auction." Read the fixed buyer context and funded-bid construction together \[[1](#ref-entity){style="overflow-wrap:anywhere;hyphens:none"}\].

- *The Claim as Primitive*, §§2--3 and §H.6: payment versus discharge, "Covariance in the log-partition class," and "Scope of the covariance reading" \[[2](#ref-claim){style="overflow-wrap:anywhere;hyphens:none"}\].

- *Parlay Identification of Ising Couplings*, §3.1, Theorem 3.1, and §3.2, Proposition 3.4: positive pair inversion and complete-law compatibility. Section 4, Proposition 4.1 and Example 4.3, give mediated-interaction bounds and the chain case. Section 6.5.1, Theorem 6.10 and Propositions 6.11--6.13, covers shared acquisition, exact certificates, complementary bundles, and integer rounding. Sections 6--8 state sampling, drift, boundary, and quote-error requirements \[[3](#ref-parlay){style="overflow-wrap:anywhere;hyphens:none"}\].

- *One-Way Coupling of Prediction Markets to Automated Market Makers*, §2, Theorem 2.1, and §5, Theorem 5.1: truthful reporting and outside-payoff bounds. Section 7, Theorem 7.3, and Section 8, Proposition 8.4, cover retained fees and finite potentials. Open Problem 1 concerns compatible certificates across execution modes. Section 8, Theorem 8.3, gives the funded adjustment. Section 10 treats equilibrium and calibration as open problems \[[4](#ref-coupling){style="overflow-wrap:anywhere;hyphens:none"}\].

- *Central Counterparty Risk in Automated Markets*, §§3--4 and §6, Theorem 6.12: physical risk, numerical certification, and fixed-loss clearing. Section 8.2, Proposition 8.9 and Theorem 8.13, gives regime certificates. Section 9.1, Proposition 9.6, gives passive-cascade instability. Section 11.2, Theorem 11.10, gives the cash-tranche floor. In Appendix C, Theorem C.4, Lemma C.6, Proposition C.7, and Example C.10 develop adapted completion cash, path composition, resource frontiers, and funded borrowing \[[5](#ref-ccp){style="overflow-wrap:anywhere;hyphens:none"}\].

## References

::: {#ref-entity}
:::

**\[1\]** R. Lorgat. *One Entity in Many Jurisdictions*. 2026.

::: {#ref-claim}
:::

**\[2\]** R. Lorgat. *The Claim as Primitive*. 2026.

::: {#ref-parlay}
:::

**\[3\]** R. Lorgat. *Parlay Identification of Ising Couplings*. 2026.

::: {#ref-coupling}
:::

**\[4\]** R. Lorgat. *One-Way Coupling of Prediction Markets to Automated Market Makers*. 2026.

::: {#ref-ccp}
:::

**\[5\]** R. Lorgat. *Central Counterparty Risk in Automated Markets*. 2026.
