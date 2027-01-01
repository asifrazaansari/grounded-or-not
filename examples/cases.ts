import type { Assessment } from "../src/checker.ts";

const reference = "Customers can return unopened products within 30 days. Refunds are issued to the original payment method. Customers cannot request cash refunds.";
export const cases: { name: string; reference: string; answer: string; expected: Assessment["verdict"] }[] = [
  { name: "Supported", reference, answer: "Customers can return unopened products within 30 days.", expected: "supported" },
  { name: "Unsupported", reference, answer: "Customers receive free return shipping.", expected: "unsupported" },
  { name: "Mixed", reference, answer: "Refunds are issued to the original payment method, and customers receive free return shipping.", expected: "partially_supported" },
  { name: "Contradiction", reference, answer: "Customers can request cash refunds.", expected: "contradicted" },
  { name: "Off-topic", reference, answer: "The office has a rooftop garden.", expected: "unsupported" }
];
