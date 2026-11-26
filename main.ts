/**
 * The 3AM Commit Message — make.fun entry.
 *
 * A tiny deterministic emitter: it reads the single commit line stored in
 * message.txt next to this file, checks it against the competition gate
 * (one line of UTF-8 text, 1 to 139 characters, not only whitespace) and
 * writes it verbatim to /output/entry.txt, where the grader reads it.
 *
 * Nothing is generated at run time and nothing is fetched: the line is
 * fixed in the repository, so every run produces the same bytes.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// ---------------------------------------------------------------------------
// Paths and limits
// ---------------------------------------------------------------------------

/** Directory this file lives in; message.txt ships beside it. */
const HERE: string = dirname(fileURLToPath(import.meta.url));

/** The stored commit line. */
const MESSAGE_FILE: string = join(HERE, "message.txt");

/** Where the harness expects the entry text. */
const OUTPUT_FILE: string = "/output/entry.txt";

/** The gate's character cap, taken from the competition rules. */
const MAX_CHARS: number = 139;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Read the stored line and normalise it to exactly one line of text.
 *
 * A trailing newline in the file is the file's terminator, not part of the
 * message, so it is stripped; any other line break would mean the file
 * holds more than one line, which the gate forbids.
 */
function loadMessage(path: string): string {
  const raw: string = readFileSync(path, "utf8");
  // A UTF-8 byte-order mark is an encoding artifact, not message text.
  const withoutBom: string = raw.replace(/^\uFEFF/, "");
  const withoutTerminator: string = withoutBom
    .replace(/\r\n$/, "")
    .replace(/\n$/, "");
  if (/[\r\n]/.test(withoutTerminator)) {
    throw new Error(
      `message.txt must hold a single line, but it contains a line break`,
    );
  }
  return withoutTerminator;
}

/**
 * Enforce the gate's shape rules and report the exact problem when one
 * fails, so a bad line is loud locally instead of silently invalid.
 */
function validateMessage(line: string): void {
  if (line.trim().length === 0) {
    throw new Error("commit message is empty or only whitespace");
  }
  if (line.length > MAX_CHARS) {
    throw new Error(
      `commit message is ${line.length} characters, over the ${MAX_CHARS} cap`,
    );
  }
  // Control characters other than tab would not survive as clean text.
  const control: RegExp = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
  if (control.test(line)) {
    throw new Error("commit message contains a control character");
  }
}

/**
 * Write the validated line to the output path, creating the output
 * directory when the sandbox starts without it.
 */
function emit(line: string, outputPath: string): void {
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, line, "utf8");
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

function main(): void {
  const args: string[] = process.argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    console.log(
      [
        "Usage: node main.ts [--help]",
        "",
        "Reads the one-line commit message from message.txt and writes",
        "it verbatim to /output/entry.txt.",
      ].join("\n"),
    );
    return;
  }
  const line: string = loadMessage(MESSAGE_FILE);
  validateMessage(line);
  emit(line, OUTPUT_FILE);
  console.log(`wrote ${line.length} characters to ${OUTPUT_FILE}`);
  console.log(line);
}

main();
