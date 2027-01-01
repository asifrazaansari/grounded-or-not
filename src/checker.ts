export type Verdict = "supported" | "unsupported" | "contradicted";
export type ClaimResult = {
  claim: string;
  verdict: Verdict;
  evidence: string | null;
  reason: string;
};
export type Assessment = {
  verdict: "supported" | "unsupported" | "partially_supported" | "contradicted";
  claims: ClaimResult[];
};

// Split sentences and clear independent conjunctions. Keep conditional clauses,
// lists, ranges and dependent phrases intact rather than assuming entailment.
export function splitClaims(text: string): string[] {
  const sentences = text.replace(/\r\n?/g, "\n")
    .split(/(?<=[.!?])\s+(?=[\p{Lu}\d])|\n+|;\s*/u);
  return sentences.flatMap(sentence => {
    const cleaned = sentence.trim().replace(/^(?:[-*•]\s+|\d+\.\s+)/, "");
    if (/\b(?:if|unless|when|provided|except|only if|as long as)\b/i.test(cleaned)) {
      return [cleaned];
    }
    return cleaned.split(/,?\s+(?:and|but)\s+(?=(?:customers?|users?|members?|orders?|refunds?|returns?|shipping|delivery|support|the\s+\w+|they|we|you|it)\s+(?:can|may|must|will|are|is|have|has|receive|require|costs?|takes?|qualif(?:y|ies))\b)/i);
  }).map(claim => claim.trim()).filter(claim => /[\p{L}\p{N}]/u.test(claim));
}

// Normalization is deliberately narrow: do not remove negation, units,
// quantifiers, modal verbs or word order. No broad synonym matching.
function normalize(text: string): string {
  return text.normalize("NFKC").toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\bcan't\b/g, "cannot")
    .replace(/\bcan not\b/g, "cannot")
    .replace(/\b(?:isn't|aren't|don't|doesn't|won't|mustn't)\b/g, word => ({
      "isn't": "is not", "aren't": "are not", "don't": "do not",
      "doesn't": "does not", "won't": "will not", "mustn't": "must not"
    }[word] ?? word))
    .replace(/[.!?]+$/g, "")
    .replace(/\s+/g, " ").trim();
}

function polarity(text: string): { base: string; negative: boolean } {
  const negative = /\b(?:cannot|not)\b/.test(text);
  return { negative, base: text.replace(/\bcannot\b/g, "can").replace(/\bnot\s+/g, "") };
}

function contradicts(claim: string, source: string): boolean {
  // Only call a polarity flip a contradiction when everything else matches.
  // Exclude nuanced negation/conditions such as "not only" or "unless".
  if (/\b(?:if|unless|except|only|never|without|not necessarily|not always)\b/.test(claim + " " + source)) return false;
  const a = polarity(claim), b = polarity(source);
  return a.negative !== b.negative && a.base === b.base;
}

export function assess(reference: string, answer: string): Assessment {
  if (!reference.trim()) throw new Error("Reference must not be empty.");
  const claims = splitClaims(answer);
  if (claims.length === 0) throw new Error("Answer must contain at least one claim.");
  const evidence = splitClaims(reference).map(raw => ({raw, normalized: normalize(raw)}));
  if (evidence.length === 0) throw new Error("Reference must contain text.");

  const results: ClaimResult[] = claims.map(claim => {
    const normalized = normalize(claim);
    const match = evidence.find(item => item.normalized === normalized);
    const conflict = evidence.find(item => contradicts(normalized, item.normalized));
    if (match && conflict) return {
      claim, verdict: "unsupported", evidence: null,
      reason: "Reference contains conflicting statements; cannot establish support."
    };
    if (match) return {
      claim, verdict: "supported", evidence: match.raw,
      reason: "Matches a reference claim after conservative normalization."
    };
    if (conflict) return {
      claim, verdict: "contradicted", evidence: conflict.raw,
      reason: "Reference expresses the opposite polarity of the same claim."
    };
    return {
      claim, verdict: "unsupported", evidence: null,
      reason: "No sufficiently direct matching reference claim; this does not establish falsity."
    };
  });
  const supported = results.filter(item => item.verdict === "supported").length;
  const verdict = supported === results.length ? "supported"
    : supported > 0 ? "partially_supported"
    : results.some(item => item.verdict === "contradicted") ? "contradicted"
    : "unsupported";
  return { verdict, claims: results };
}
