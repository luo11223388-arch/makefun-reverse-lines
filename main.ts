// Last Line First — reverse the lines of a file, byte for byte.
// Only LF (0x0A) ends a line; every other byte (CR, BOM, NUL, multibyte
// UTF-8) stays exactly where its line puts it. Working on the raw Buffer
// means no decoding can drop a byte-order mark or repair a character.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";

const inputDirectory = process.env.MAKEFUN_INPUT_DIR ?? "/input";
const outputDirectory = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

try {
  const inputFile = readdirSync(inputDirectory).find((name) =>
    name.endsWith(".in"),
  );
  if (!inputFile) throw new Error(`no .in file in ${inputDirectory}`);
  const data = readFileSync(`${inputDirectory}/${inputFile}`);

  // Record only each line's start offset. A line's end (excluding its LF)
  // is the next line's start minus one, so a second ends array would just
  // repeat that; dropping it halves the offset memory on a million-line
  // file (the empty-lines case) and the garbage that comes with it.
  // A trailing LF ends the last line; it does not start an extra empty one.
  // A last line with no LF is still a line and gains one in the answer.
  const starts: number[] = [];
  let lineStart = 0;
  for (;;) {
    const newline = data.indexOf(10, lineStart);
    if (newline === -1) break;
    starts.push(lineStart);
    lineStart = newline + 1;
  }
  const hasFinalNewline = data.length === 0 || lineStart === data.length;
  if (!hasFinalNewline) starts.push(lineStart);
  // The last line ends at the final LF when there is one, else at EOF.
  // (An empty file has no lines, so lastEnd is never read then.)
  const lastEnd = hasFinalNewline ? data.length - 1 : data.length;

  // Copy the lines out in reverse order into one pre-sized buffer, so a
  // million lines cost one allocation and no string ever re-encodes a byte.
  const answer = Buffer.alloc(data.length + (hasFinalNewline ? 0 : 1));
  let position = 0;
  for (let line = starts.length - 1; line >= 0; line--) {
    const end = line + 1 < starts.length ? starts[line + 1] - 1 : lastEnd;
    data.copy(answer, position, starts[line], end);
    position += end - starts[line];
    answer[position++] = 10;
  }

  mkdirSync(outputDirectory, { recursive: true });
  const outputFile = `${inputFile.slice(0, -3)}.out`;
  writeFileSync(`${outputDirectory}/${outputFile}`, answer);
  console.log(
    `reversed ${starts.length} lines: ${inputFile} -> ${outputFile} (${answer.length} bytes)`,
  );
} catch (error) {
  console.error("Failed to reverse lines:", error);
  process.exitCode = 1;
}
