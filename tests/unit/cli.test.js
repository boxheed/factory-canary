'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Readable } = require('node:stream');

const { runCli } = require('../../src/cli.js');

const CLI_PATH = path.resolve(__dirname, '../../src/cli.js');

/**
 * Execute the CLI as a subprocess and capture status, stdout, and stderr.
 *
 * @param {string[]} args CLI arguments.
 * @param {{ input?: string }} [options] Optional stdin payload.
 * @returns {import('node:child_process').SpawnSyncReturns<string>}
 */
function execCli(args, { input } = {}) {
  return spawnSync(process.execPath, [CLI_PATH, ...args], {
    input,
    encoding: 'utf8',
  });
}

/**
 * Create a writable capture helper for runCli unit tests.
 *
 * @returns {{ stream: { write: (chunk: string) => boolean }, text: () => string }}
 */
function createBufferWriter() {
  let content = '';
  return {
    stream: {
      write(chunk) {
        content += chunk;
        return true;
      },
    },
    text() {
      return content;
    },
  };
}

describe('WO-001 JSON Formatter CLI', () => {
  let tempDir;

  before(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wo-001-cli-test-'));
  });

  after(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  function writeTempFile(name, content) {
    const filePath = path.join(tempDir, name);
    fs.writeFileSync(filePath, content, 'utf8');
    return filePath;
  }

  describe('Help output', () => {
    for (const flag of ['--help', '-h']) {
      it(`prints usage documentation for ${flag}`, () => {
        const res = execCli([flag]);
        assert.equal(res.status, 0);
        assert.equal(res.stderr, '');
        assert.match(res.stdout, /\[file\]/);
        assert.match(res.stdout, /--indent <n>/);
        assert.match(res.stdout, /--compact/);
        assert.match(res.stdout, /--help/);
      });
    }
  });

  describe('Default pretty-printing (2-space indent)', () => {
    const raw = '{"b":[1,2],"a":{"x":true}}';
    const expected = `${JSON.stringify(JSON.parse(raw), null, 2)}\n`;

    it('formats JSON from stdin with 2-space indent and trailing newline', () => {
      const res = execCli([], { input: raw });
      assert.equal(res.status, 0);
      assert.equal(res.stderr, '');
      assert.equal(res.stdout, expected);
    });

    it('formats JSON from a file with 2-space indent and trailing newline', () => {
      const filePath = writeTempFile('default.json', raw);
      const res = execCli([filePath]);
      assert.equal(res.status, 0);
      assert.equal(res.stderr, '');
      assert.equal(res.stdout, expected);
    });
  });

  describe('Custom indentation (--indent <n>)', () => {
    const raw = '{"a":{"b":[1,2]}}';

    it('supports --indent 4 before file path', () => {
      const filePath = writeTempFile('indent4-before.json', raw);
      const res = execCli(['--indent', '4', filePath]);
      assert.equal(res.status, 0);
      assert.equal(res.stderr, '');
      assert.equal(res.stdout, `${JSON.stringify(JSON.parse(raw), null, 4)}\n`);
    });

    it('supports --indent=4 before file path', () => {
      const filePath = writeTempFile('indent4-eq-before.json', raw);
      const res = execCli(['--indent=4', filePath]);
      assert.equal(res.status, 0);
      assert.equal(res.stderr, '');
      assert.equal(res.stdout, `${JSON.stringify(JSON.parse(raw), null, 4)}\n`);
    });

    it('supports --indent 4 and --indent=4 after file path', () => {
      const filePath = writeTempFile('indent4-after.json', raw);
      const expected = `${JSON.stringify(JSON.parse(raw), null, 4)}\n`;

      const spaced = execCli([filePath, '--indent', '4']);
      assert.equal(spaced.status, 0);
      assert.equal(spaced.stderr, '');
      assert.equal(spaced.stdout, expected);

      const equals = execCli([filePath, '--indent=4']);
      assert.equal(equals.status, 0);
      assert.equal(equals.stderr, '');
      assert.equal(equals.stdout, expected);
    });

    it('supports --indent 4 from stdin', () => {
      const res = execCli(['--indent', '4'], { input: raw });
      assert.equal(res.status, 0);
      assert.equal(res.stderr, '');
      assert.equal(res.stdout, `${JSON.stringify(JSON.parse(raw), null, 4)}\n`);
    });

    it('accepts --indent 0 for file and stdin', () => {
      const filePath = writeTempFile('indent0.json', raw);
      const expected = `${JSON.stringify(JSON.parse(raw), null, 0)}\n`;

      const fileRes = execCli(['--indent', '0', filePath]);
      assert.equal(fileRes.status, 0);
      assert.equal(fileRes.stderr, '');
      assert.equal(fileRes.stdout, expected);

      const stdinRes = execCli(['--indent=0'], { input: raw });
      assert.equal(stdinRes.status, 0);
      assert.equal(stdinRes.stderr, '');
      assert.equal(stdinRes.stdout, expected);
    });
  });

  describe('Compact output (--compact)', () => {
    const prettyRaw = '{\n  "a": 1,\n  "b": [ true, null, "hi" ]\n}\n';
    const expected = '{"a":1,"b":[true,null,"hi"]}\n';

    it('outputs minified single-line JSON from file (flag before or after)', () => {
      const filePath = writeTempFile('compact.json', prettyRaw);

      const beforeRes = execCli(['--compact', filePath]);
      assert.equal(beforeRes.status, 0);
      assert.equal(beforeRes.stderr, '');
      assert.equal(beforeRes.stdout, expected);

      const afterRes = execCli([filePath, '--compact']);
      assert.equal(afterRes.status, 0);
      assert.equal(afterRes.stderr, '');
      assert.equal(afterRes.stdout, expected);
    });

    it('outputs minified single-line JSON from stdin', () => {
      const res = execCli(['--compact'], { input: prettyRaw });
      assert.equal(res.status, 0);
      assert.equal(res.stderr, '');
      assert.equal(res.stdout, expected);
    });
  });

  describe('All valid JSON root values', () => {
    const cases = [
      { label: 'empty object', input: '{}', expected: '{}\n' },
      { label: 'empty array', input: '[]', expected: '[]\n' },
      { label: 'string', input: '"hello"', expected: '"hello"\n' },
      { label: 'positive integer', input: '42', expected: '42\n' },
      { label: 'zero', input: '0', expected: '0\n' },
      { label: 'negative float', input: '-3.14', expected: '-3.14\n' },
      { label: 'boolean true', input: 'true', expected: 'true\n' },
      { label: 'boolean false', input: 'false', expected: 'false\n' },
      { label: 'null', input: 'null', expected: 'null\n' },
    ];

    for (const { label, input, expected } of cases) {
      it(`formats root ${label} from stdin and file`, () => {
        const stdinRes = execCli([], { input });
        assert.equal(stdinRes.status, 0);
        assert.equal(stdinRes.stderr, '');
        assert.equal(stdinRes.stdout, expected);

        const filePath = writeTempFile(`root-${label.replace(/\s+/g, '-')}.json`, input);
        const fileRes = execCli([filePath]);
        assert.equal(fileRes.status, 0);
        assert.equal(fileRes.stderr, '');
        assert.equal(fileRes.stdout, expected);
      });
    }
  });

  describe('Invalid JSON handling', () => {
    const invalidInputs = [
      { label: 'malformed object', raw: '{"a":}' },
      { label: 'trailing comma', raw: '{"a": 1,}' },
      { label: 'plain text', raw: 'not json' },
      { label: 'empty string', raw: '' },
      { label: 'whitespace only', raw: '   \n\t ' },
    ];

    for (const { label, raw } of invalidInputs) {
      it(`exits non-zero with stderr message for ${label} via stdin and file`, () => {
        const stdinRes = execCli([], { input: raw });
        assert.notEqual(stdinRes.status, 0);
        assert.equal(stdinRes.stdout, '');
        assert.ok(stdinRes.stderr.trim().length > 0);

        const filePath = writeTempFile(`invalid-${label.replace(/\s+/g, '-')}.json`, raw);
        const fileRes = execCli([filePath]);
        assert.notEqual(fileRes.status, 0);
        assert.equal(fileRes.stdout, '');
        assert.ok(fileRes.stderr.trim().length > 0);
      });
    }
  });

  describe('Missing or unreadable file handling', () => {
    it('fails clearly when file does not exist', () => {
      const missingPath = path.join(tempDir, 'does-not-exist.json');
      const res = execCli([missingPath]);
      assert.notEqual(res.status, 0);
      assert.equal(res.stdout, '');
      assert.match(res.stderr, /Failed to read file/);
    });

    it('fails clearly when path points to a directory', () => {
      const res = execCli([tempDir]);
      assert.notEqual(res.status, 0);
      assert.equal(res.stdout, '');
      assert.match(res.stderr, /Failed to read file/);
    });

    it('fails clearly when given an empty string file argument', () => {
      const res = execCli(['']);
      assert.notEqual(res.status, 0);
      assert.equal(res.stdout, '');
      assert.match(res.stderr, /Failed to read file/);
    });

    it('fails clearly on unreadable file EACCES via runCli', async () => {
      const stdout = createBufferWriter();
      const stderr = createBufferWriter();
      const code = await runCli(['secret.json'], {
        stdin: Readable.from([]),
        stdout: stdout.stream,
        stderr: stderr.stream,
        readFile: async () => {
          const err = new Error('EACCES: permission denied');
          err.code = 'EACCES';
          throw err;
        },
      });
      assert.notEqual(code, 0);
      assert.equal(stdout.text(), '');
      assert.match(stderr.text(), /Failed to read file "secret\.json"/);
    });

    if (typeof process.getuid === 'function' && process.getuid() !== 0) {
      it('fails clearly on chmod 000 file in subprocess when non-root', () => {
        const lockedPath = writeTempFile('locked.json', '{"ok":true}');
        fs.chmodSync(lockedPath, 0o000);
        try {
          const res = execCli([lockedPath]);
          assert.notEqual(res.status, 0);
          assert.equal(res.stdout, '');
          assert.match(res.stderr, /Failed to read file/);
        } finally {
          fs.chmodSync(lockedPath, 0o644);
        }
      });
    }
  });

  describe('Invalid flags and argument handling', () => {
    const invalidArgCases = [
      { label: 'unknown long flag', args: ['--bogus'] },
      { label: 'unknown short flag', args: ['-x'] },
      { label: '--compact=true value form', args: ['--compact=true'] },
      { label: '--indent missing value', args: ['--indent'] },
      { label: '--indent= empty value', args: ['--indent='] },
      { label: '--indent negative value', args: ['--indent', '-1'] },
      { label: '--indent non-numeric value', args: ['--indent', 'abc'] },
      { label: '--indent float value', args: ['--indent', '1.5'] },
      { label: '--indent plus-prefixed value', args: ['--indent', '+2'] },
      { label: 'conflicting --compact and --indent', args: ['--compact', '--indent', '2'] },
      { label: 'conflicting --indent and --compact', args: ['--indent', '2', '--compact'] },
      { label: 'conflicting --compact and --indent=0', args: ['--compact', '--indent=0'] },
      { label: 'multiple positional file arguments', args: ['a.json', 'b.json'] },
    ];

    for (const { label, args } of invalidArgCases) {
      it(`rejects ${label}`, () => {
        const res = execCli(args, { input: '{}' });
        assert.notEqual(res.status, 0);
        assert.equal(res.stdout, '');
        assert.ok(res.stderr.trim().length > 0);
      });
    }

    it('allows dash-prefixed filename after -- option terminator', () => {
      const dashFile = writeTempFile('-dash.json', '{"dash":true}');
      const res = execCli(['--compact', '--', dashFile]);
      assert.equal(res.status, 0);
      assert.equal(res.stderr, '');
      assert.equal(res.stdout, '{"dash":true}\n');
    });
  });
});
