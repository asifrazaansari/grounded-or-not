import { readFileSync } from "node:fs";
import { assess } from "./checker.ts";
import { cases } from "../examples/cases.ts";

const args = process.argv.slice(2);
try {
  if (args.length === 1 && args[0] === "--demo") {
    console.log(JSON.stringify(cases.map(({ name, reference, answer }) => ({
      name, ...assess(reference, answer)
    })), null, 2));
  } else if (args.length === 1 && args[0] === "--help") {
    console.log("Usage: npm run check -- <reference.txt> <answer.txt>\nDemo: npm run demo");
  } else if (args.length === 2) {
    console.log(JSON.stringify(assess(readFileSync(args[0], "utf8"), readFileSync(args[1], "utf8")), null, 2));
  } else {
    throw new Error("Usage: npm run check -- <reference.txt> <answer.txt> (or npm run demo)");
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
