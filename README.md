# Grounded or Not

A small, offline TypeScript checker for evaluating whether claims in an AI-generated support answer are grounded in a given reference document.

## Run it

Requires Node.js 22.18+ (native TypeScript type stripping). No dependencies, API keys, model calls or installations are required.

```sh
npm run demo
npm test
npm run check -- reference.txt answer.txt
```

The demo contains five synthetic policy examples: supported, unsupported, mixed, contradicted and off-topic.

## Example

Reference: `Customers can return unopened products within 30 days. Refunds are issued to the original payment method.`

Answer: `Refunds are issued to the original payment method, and customers receive free return shipping.`

The checker returns JSON with an overall verdict and a result for each extracted claim:

```json
{
  "verdict": "partially_supported",
  "claims": [
    {
      "claim": "Refunds are issued to the original payment method",
      "verdict": "supported",
      "evidence": "Refunds are issued to the original payment method.",
      "reason": "Matches a reference claim after conservative normalization."
    },
    {
      "claim": "customers receive free return shipping.",
      "verdict": "unsupported",
      "evidence": null,
      "reason": "No sufficiently direct matching reference claim; this does not establish falsity."
    }
  ]
}
```

## Approach

1. Split the answer and reference into sentence-like claims and selected independent conjunctions.
2. Normalize case, whitespace, terminal punctuation and common contractions while retaining meaningful words, numbers and conditions.
3. Find a direct normalized match in the reference. For a narrow explicit negation flip with otherwise identical wording, report a contradiction. If matching and conflicting evidence both exist, abstain.
4. Return the original matching reference excerpt and the reason, or null evidence where there is no direct support.
5. Aggregate: all supported → supported; some supported → partially supported; none supported with an explicit conflict → contradicted; otherwise unsupported.

The exported `assess(reference, answer)` function is separate from the CLI. Tests use Node's built-in test runner. Inputs are treated as data; there is no execution of instructions embedded in an answer.

## Trade-offs and limitations

This is intentionally a conservative lexical baseline, not a general natural-language inference engine.

- Paraphrases, pronouns, inference across sentences and equivalent quantities may be missed. Unsupported means insufficient evidence under these rules, not necessarily false.
- Claim splitting handles sentences, semicolons, lines and a limited set of independent conjunctions; it can miss coordinated predicates, abbreviations and context spanning lines. Complex conditional statements and exception scopes require human review.
- Explicit polarity checks are narrow heuristics; they do not detect all numeric contradictions or nuanced negation.
- The checker does not infer what facts an answer was required to include; doing so needs the original question or a checklist of required facts.
- Same wording is not proof of real-world truth; grounding is relative to the supplied reference, which can itself be incomplete or incorrect.

With more time, use a labeled evaluation set of policy questions and hard negatives, and add a local natural-language inference model for candidate evidence verification, measuring false-support rates separately from recall.

## Structure

- `src/checker.ts` — claim extraction, normalization and verdicts
- `src/cli.ts` — file-based CLI and demo
- `examples/cases.ts` — five synthetic scenarios
- `test/` — core and CLI automated tests

AI coding assistance was used to draft the implementation and test fixtures. Review the code and adapt the examples before using it as a personal assessment submission.
