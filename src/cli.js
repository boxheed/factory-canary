#!/usr/bin/env node
'use strict';

const fs = require('node:fs');

const USAGE = [
  'Usage: node src/cli.js [options] [file]',
  '',
  'Format JSON from [file] or stdin and write to stdout with a trailing newline.',
  '',
  'Options:',
  '  --indent <n>   Number of spaces per indentation level (non-negative integer, default: 2)',
  '  --compact      Output minified single-line JSON',
  '  -h, --help     Display this help message',
  '',
].join('\n');

/**
 * Error type for expected CLI validation, I/O, and JSON parse failures.
 */
class CliError extends Error {
  /**
   * @param {string} message Human-readable error message.
   */
  constructor(message) {
    super(message);
    this.name = 'CliError';
  }
}

/**
 * Parse and validate an indentation width value.
 *
 * @param {string} rawValue Raw flag value.
 * @returns {number} Non-negative safe integer indentation width.
 */
function parseIndent(rawValue) {
  if (typeof rawValue !== 'string' || !/^\d+$/.test(rawValue)) {
    throw new CliError(
      `Invalid value for --indent: "${rawValue}". Expected a non-negative integer.`
    );
  }

  const parsed = Number(rawValue);
  if (!Number.isSafeInteger(parsed)) {
    throw new CliError(
      `Invalid value for --indent: "${rawValue}". Expected a safe non-negative integer.`
    );
  }

  return parsed;
}

/**
 * Parse CLI arguments into formatter options.
 *
 * @param {string[]} argv Arguments excluding node executable and script path.
 * @returns {{ help: boolean, compact: boolean, indent: number, filePath: string | null }}
 */
function parseArgs(argv) {
  let compact = false;
  let indent = 2;
  let indentSpecified = false;
  let filePath = null;
  let parsingOptions = true;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (parsingOptions && arg === '--') {
      parsingOptions = false;
      continue;
    }

    if (parsingOptions && (arg === '--help' || arg === '-h')) {
      return { help: true, compact: false, indent: 2, filePath: null };
    }

    if (parsingOptions && arg === '--compact') {
      compact = true;
      continue;
    }

    if (parsingOptions && arg === '--indent') {
      if (i + 1 >= argv.length) {
        throw new CliError('Missing value for --indent. Expected a non-negative integer.');
      }
      i += 1;
      indent = parseIndent(argv[i]);
      indentSpecified = true;
      continue;
    }

    if (parsingOptions && arg.startsWith('--indent=')) {
      const rawValue = arg.slice('--indent='.length);
      if (rawValue === '') {
        throw new CliError('Missing value for --indent. Expected a non-negative integer.');
      }
      indent = parseIndent(rawValue);
      indentSpecified = true;
      continue;
    }

    if (parsingOptions && arg.startsWith('-')) {
      throw new CliError(`Unknown flag: ${arg}. Run with --help for usage.`);
    }

    if (filePath !== null) {
      throw new CliError(
        `Unexpected extra file argument: "${arg}". Only one input file is supported.`
      );
    }

    filePath = arg;
  }

  if (compact && indentSpecified) {
    throw new CliError('Conflicting flags: --compact and --indent cannot be used together.');
  }

  return { help: false, compact, indent, filePath };
}

/**
 * Read all UTF-8 text from an async iterable stream.
 *
 * @param {NodeJS.ReadableStream | AsyncIterable<Buffer | string>} stream Input stream.
 * @returns {Promise<string>}
 */
async function readStream(stream) {
  const chunks = [];
  for await (const chunk of stream) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/**
 * Parse raw JSON text and return formatted JSON ending in a single newline.
 *
 * @param {string} rawInput Raw JSON input text.
 * @param {{ compact?: boolean, indent?: number }} [options] Formatting options.
 * @returns {string}
 */
function formatJson(rawInput, { compact = false, indent = 2 } = {}) {
  if (rawInput.trim() === '') {
    throw new CliError('Invalid JSON: input is empty.');
  }

  let parsed;
  try {
    parsed = JSON.parse(rawInput);
  } catch (err) {
    throw new CliError(`Invalid JSON: ${err.message}`);
  }

  const formatted = compact ? JSON.stringify(parsed) : JSON.stringify(parsed, null, indent);
  return `${formatted}\n`;
}

/**
 * Execute the CLI with injectable I/O streams and file reader.
 *
 * @param {string[]} argv CLI argument list.
 * @param {{
 *   stdin?: NodeJS.ReadableStream | AsyncIterable<Buffer | string>,
 *   stdout?: { write: (chunk: string) => unknown },
 *   stderr?: { write: (chunk: string) => unknown },
 *   readFile?: (filePath: string, encoding: string) => Promise<string>,
 * }} [io]
 * @returns {Promise<number>} Exit code (`0` on success, `1` on error).
 */
async function runCli(argv, io = {}) {
  const stdin = io.stdin ?? process.stdin;
  const stdout = io.stdout ?? process.stdout;
  const stderr = io.stderr ?? process.stderr;
  const readFile = io.readFile ?? fs.promises.readFile;

  try {
    const options = parseArgs(argv);
    if (options.help) {
      stdout.write(USAGE);
      return 0;
    }

    let rawInput;
    if (options.filePath !== null) {
      try {
        rawInput = await readFile(options.filePath, 'utf8');
      } catch (err) {
        throw new CliError(`Failed to read file "${options.filePath}": ${err.message}`);
      }
    } else {
      try {
        rawInput = await readStream(stdin);
      } catch (err) {
        throw new CliError(`Failed to read stdin: ${err.message}`);
      }
    }

    const output = formatJson(rawInput, {
      compact: options.compact,
      indent: options.indent,
    });
    stdout.write(output);
    return 0;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    stderr.write(`Error: ${message}\n`);
    return 1;
  }
}

module.exports = {
  CliError,
  USAGE,
  parseIndent,
  parseArgs,
  readStream,
  formatJson,
  runCli,
};

if (require.main === module) {
  runCli(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
