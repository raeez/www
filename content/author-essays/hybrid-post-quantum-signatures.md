# Hybrid Post-Quantum Signatures

Thirty years from now, an institution may need a board resolution signed today to establish who authorised a transaction. The same applies to a securities filing, a regulatory attestation, or a record of ownership. Their useful lives can exceed the lives of the cryptographic schemes that authenticate them.

An archive therefore needs a way to preserve evidence as those schemes age. I favour signing long-lived institutional records with several schemes built on different assumptions, then renewing their protection before those assumptions fail. Surviving components can give the custodian time to maintain the archive.

## The evidence has to survive the retention period {#a-signature-has-to-survive-its-retention-period}

Consider a sanctions attestation signed with Ed25519 in 2026. Its signature binds the statement to a signing key. Suppose an attacker gains the ability to forge signatures under that key in 2040. The attacker can then produce a different statement with a signature that also verifies. Verification alone cannot tell the custodian which statement the issuer signed in 2026.

A sufficiently large quantum computer running Shor's algorithm would threaten RSA and elliptic-curve signatures, including Ed25519. An attacker can retain public records and acquire stronger computational capabilities during their retention period. A public filing and the signer's public key may already be in circulation.

The date of the first machine capable of such a forgery is uncertain. The relevant deadline depends on how long the evidence must last and how long migration takes. The custodian must finish the migration while the old protection holds. A thirty-year retention obligation already requires planning for changes in cryptographic assumptions.

When an institution changes its signing scheme, what becomes of the records already on file? Their original attester may have dissolved, their supporting evidence may have been lawfully deleted, and their governing rules may have changed. Repeating the original evaluation can become impossible. Preserving the evidence of that evaluation needs its own procedure.

## Require every component to verify

The construction combines Ed25519, ML-DSA-65, and SLH-DSA-SHA2-128s. These supply a classical elliptic-curve signature, a module-lattice signature, and a stateless hash-based signature. The signer generates the three key pairs independently and uses them only to issue complete composites. The archive retains evidence binding the set of public keys to the signer.

Each component signs the same canonical encoding of the record. That encoding includes a suite tag naming the algorithms and parameter sets. Distinct records or suites must give distinct encodings. The verifier checks that the keys belong to the signer and that the tag names the required suite. A verifier accepts the composite only when every component verifies.

A valid composite on a record never submitted for signing contains three valid signatures on a new message. If one component remains unforgeable under chosen-message attack, the composite is unforgeable against the same adversary. The concatenation theorem of [Bindel, Herath, McKague, and Stebila](https://www.douglas.stebila.ca/files/research/papers/PQCrypto-BHMS17-full.pdf), §4.1, supplies the two-component unforgeability result. Applying that construction twice gives the three-component argument. A single component still verifies on those same bytes, but it cannot satisfy the archive's acceptance rule.

A cryptographic break of one component can leave the composite protected by another. A faulty verifier can still reject authentic records because acceptance requires all components. If a verifier is unavailable, the custodian cannot complete the check.

The [cryptographic profile in *The Sovereign Jurisdiction Network*, §8.8](https://research.momentum.inc/papers/sovereign-jurisdiction-network.html#cryptographic-continuity-and-trust-boundary) sets out this boundary. Signatures authenticate statements under their key-binding assumptions. The issuer's legal authority, the truth of its statement, and the correctness of its evaluation require separate evidence.

## Why include a hash-based signature

RFC 8032 specified Ed25519 in 2017. ML-DSA uses module-lattice assumptions. Its analysis rests on Module Learning with Errors and a self-target variant of the module short-integer-solution problem. The hash-based component gives the archive a different basis for continued authentication.

SLH-DSA uses the [SPHINCS+ framework](https://sphincs.org/data/sphincs%2B-paper.pdf), in which a pseudorandom function supplies the secret values for each few-time signature key. Each signature carries a randomiser. For a fixed public key, the randomiser and the message together determine the digest. The digest selects a few-time key and the positions of the secret values to reveal. It must be infeasible to find a new pair of randomiser and message that selects only positions already used under that key. This property of the digest function is called interleaved target subset resilience.

[Hülsing and Kudinov](https://eprint.iacr.org/2022/346.pdf) also require resistance to target collisions across many positions in the hash chains and trees. A collision between two arbitrary inputs to SHA-256 does not by itself give a valid signature on a new record.

The parameter choice matters as much as the family name. SLH-DSA-SHA2-128s uses SHA-256 with sixteen-byte values for its principal chaining and pseudorandom-function outputs. The SHA-256 name therefore does not imply 256-bit targets throughout the scheme. If exactly one 128-bit string is marked, Grover's algorithm takes on the order of $2^{64}$ oracle queries to find it. Zalka proved this order optimal for unstructured search at any fixed positive probability of success. A bound on queries to a black box gives no running time for forging a signature.

NIST places this hash-based parameter set in security category 1, while ML-DSA-65 is category 3. Category 1 is the lowest standardised category. The category claims in [FIPS 205](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.205.pdf) assume at most $2^{64}$ messages per SLH-DSA key pair. To match ML-DSA-65 at category 3, the archive can choose SLH-DSA-SHA2-192s, with a 16,224-byte signature. SLH-DSA-SHA2-256s targets category 5 and uses a 29,792-byte signature.

For the ‘simple’ construction used in SLH-DSA, Hülsing and Kudinov model the underlying hash as a quantum-accessible random oracle. In that model, their tight bound on preimage resistance holds unconditionally for one target. For several targets they prove a weaker bound unconditionally and derive the tight bound from a conjecture. That model is distinct from a proof of the corresponding properties of concrete SHA-256. I favour keeping both post-quantum signatures because they rely on different assumptions.

## The cost is explicit

The archive stores a signature with each record. Many records can share the same set of public keys.

| Component | Signature bytes | Public-key bytes |
| --- | ---: | ---: |
| Ed25519 | 64 | 32 |
| ML-DSA-65 | 3,309 | 1,952 |
| SLH-DSA-SHA2-128s | 7,856 | 32 |
| Total | **11,229** | **2,016** |

These are raw component fields. Suite tags and envelope encoding add overhead. [RFC 8032](https://www.rfc-editor.org/rfc/rfc8032.html), [FIPS 204](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.204.pdf), and FIPS 205 specify the component lengths.

At a given security category, the ‘s’ parameter sets favour smaller signatures and the ‘f’ sets favour faster signing. SLH-DSA-SHA2-128f uses 17,088 signature bytes. Actual signing and verification times depend on the implementation and hardware, so the archive must measure its own workload.

For records retained beside substantial legal documents, 11,229 bytes per signature can be an acceptable cost. Signing each network packet presents a different budget. Event frequency, retention volume, latency requirements, and the cost of signature renewal determine whether the construction fits.

The continuing operational cost deserves equal attention. A signer maintains three key pairs, including their generation, custody, rotation, and eventual retirement. The custodian needs to verify all three schemes with the exact parameter sets named by historical records. Compromise of the complete signing environment defeats this diversity. Side-channel protection and encrypted-record confidentiality remain separate requirements.

## Renew the evidence while it is still trustworthy

Suppose the custodian obtains a trusted timestamp in 2026 covering the sanctions attestation and its Ed25519 signature together. The archive keeps the signed record, the timestamp and the evidence binding the key to the issuer. A successor also needs the certificates and revocation information required to validate the signature and the timestamp.

Re-anchoring appends a fresh witness under a successor scheme while the earlier evidence remains trustworthy. It preserves the original record and signature. Here the new witness is a timestamp. The custodian must obtain it before the previous timestamp's certificate becomes invalid or its algorithms weaken. The original attester need not repeat the evaluation.

[RFC 4998](https://www.rfc-editor.org/rfc/rfc4998.html#section-5) distinguishes renewal of timestamps from renewal of the underlying hash protection. A new timestamp on the hash of the previous timestamp token extends the chain. Every hash tree in that chain uses the same hash algorithm. Before that algorithm weakens, the custodian uses its successor to hash each retained object and, separately, the encoded sequence of its earlier timestamp chains. A timestamp covering both hashes starts a new chain. Signing the old digest again would retain the old weakness.

Later verification follows the retained renewal history and the applicable archival policy. Each timestamp must have been valid when its successor was issued, and the last must still be valid. The custodian can then distinguish the signed attestation that already existed in 2026 from the forgery first produced in 2040. A first timestamp obtained in 2040 cannot establish that distinction on its own.

Had the issuer used the composite in 2026, the custodian would check all three signatures in 2040. Even if Ed25519 had failed, a new statement would need valid ML-DSA and SLH-DSA signatures. That protection is independent of the timestamp, which has its own renewal deadline. The archive still needs intact records, securely bound keys, functioning verifiers, and timely renewal.

Choose parameters and custody arrangements that let a successor verify, renew, and produce the record when it is challenged.
