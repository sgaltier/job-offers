import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const CLI = fileURLToPath(new URL('../cern-job.js', import.meta.url));
const FIXTURES = fileURLToPath(new URL('./fixtures/', import.meta.url));

const REAL_PAGES = ['planning-engineer', 'event-reconstruction-physicist', 'short-term-internship'];

const COMPLETE_HEADER = `
  <h1 class="job-offer__title">Synthetic Job</h1>
  <div class="job-offer__header-infos">
    <span class="location">Geneva, Switzerland</span>
    <span class="ref">REF-1</span>
    <div class="before">Before 01/01/2030 at 23:59 (Geneva Time)</div>
    <a class="btn apply" href="https://example.org/apply">Apply now</a>
  </div>`;

const COMPLETE_SECTIONS = `
  <div class="job-offer__responsibilities"><ul><li>Responsibility</li></ul></div>
  <div class="job-offer__profile-list"><ul><li>Profile</li></ul></div>
  <div class="job-offer__skills"><ul><li>Skill</li></ul></div>
  <div class="job-offer__conditions-top">
    <div class="item"><strong>Grade range:</strong> <span>6</span></div>
  </div>`;

const SYNTHETIC_PAGES = {
  '/rich-text/': `${COMPLETE_HEADER}
    <div class="job-offer__missions">
      <h3>What you'll do</h3>
      <div class="content"><br>
        <p>A <strong>bold</strong> word, an <em>italic</em> word and a <a href="https://example.org/x">link</a>.</p>
        <p>Master&#039;s &amp; PhD
           on several lines</p>
        Loose text<br>without a paragraph
        <ul><li>First <b>item</b></li><li></li><li>Second item</li></ul>
      </div>
      <div class="content content-more"><p>Costs <strong>$&amp; more</strong>.</p></div>
    </div>
    ${COMPLETE_SECTIONS}`,
  '/missing-parts/': `
    <h1 class="job-offer__title">Partial Job</h1>
    <div class="job-offer__missions"><div class="content"><p>Mission.</p></div></div>
    <div class="job-offer__responsibilities"><ul><li>Responsibility</li></ul></div>`,
  '/not-a-job/': '<html><body><h1>Welcome to CERN careers</h1></body></html>',
};

const server = createServer((request, response) => {
  const realPage = REAL_PAGES.find((name) => request.url === `/${name}/`);
  const body = realPage
    ? readFileSync(join(FIXTURES, `${realPage}.html`))
    : SYNTHETIC_PAGES[request.url];
  response.writeHead(body ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(body ?? 'Not found');
});

let baseUrl;
let workDir;
const workDirs = [];

function runCli(args) {
  return new Promise((resolve) => {
    execFile(process.execPath, [CLI, ...args], { cwd: workDir }, (error, stdout, stderr) => {
      resolve({ code: error ? error.code : 0, stdout, stderr });
    });
  });
}

before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  server.close();
  await Promise.all(workDirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

beforeEach(async () => {
  workDir = await mkdtemp(join(tmpdir(), 'cern-job-test-'));
  workDirs.push(workDir);
});

describe('Markdown generated from real job pages', () => {
  for (const name of REAL_PAGES) {
    it(`matches the expected file for ${name}`, async () => {
      const result = await runCli([`${baseUrl}/${name}/`, '-o', 'out.md']);
      assert.equal(result.code, 0, result.stderr);
      assert.equal(result.stderr, '');
      // Tolerates expected files checked out with CRLF line endings.
      const expected = (await readFile(join(FIXTURES, `${name}.md`), 'utf8')).replace(/\r\n/g, '\n');
      assert.equal(await readFile(join(workDir, 'out.md'), 'utf8'), expected);
    });
  }
});

describe('Rich text conversion', () => {
  it('converts inline formatting, entities, whitespace and lists', async () => {
    const result = await runCli([`${baseUrl}/rich-text/`, '-o', 'out.md']);
    assert.equal(result.code, 0, result.stderr);
    const markdown = await readFile(join(workDir, 'out.md'), 'utf8');
    const mission = markdown.slice(
      markdown.indexOf("## What you'll do\n\n") + "## What you'll do\n\n".length,
      markdown.indexOf('\n\n## Your responsibilities'),
    );
    assert.equal(
      mission,
      [
        'A **bold** word, an *italic* word and a [link](https://example.org/x).',
        "Master's & PhD on several lines",
        'Loose text without a paragraph',
        '- First **item**\n- Second item',
        'Costs **$& more**.',
      ].join('\n\n'),
    );
  });
});

describe('Missing page parts', () => {
  it('omits them, warns about each one and still writes the file', async () => {
    const result = await runCli([`${baseUrl}/missing-parts/`, '-o', 'out.md']);
    assert.equal(result.code, 0, result.stderr);
    for (const field of ['Reference', 'Location', 'Application deadline', 'Apply']) {
      assert.match(result.stderr, new RegExp(`field "${field}" not found`));
    }
    for (const section of ['Your profile', 'Your skills', 'Conditions']) {
      assert.match(result.stderr, new RegExp(`section "${section}" not found`));
    }
    assert.equal(
      await readFile(join(workDir, 'out.md'), 'utf8'),
      "# Partial Job\n\n## What you'll do\n\nMission.\n\n## Your responsibilities\n- Responsibility\n",
    );
  });
});

describe('Output file', () => {
  it('uses "Job description.md" in the current directory by default', async () => {
    const result = await runCli([`${baseUrl}/rich-text/`]);
    assert.equal(result.code, 0, result.stderr);
    assert.match(await readFile(join(workDir, 'Job description.md'), 'utf8'), /^# Synthetic Job\n/);
  });

  it('refuses to overwrite an existing file', async () => {
    const target = join(workDir, 'out.md');
    await writeFile(target, 'keep me');
    const result = await runCli([`${baseUrl}/rich-text/`, '-o', 'out.md']);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /already exists/);
    assert.equal(await readFile(target, 'utf8'), 'keep me');
  });

  it('overwrites an existing file with --force', async () => {
    const target = join(workDir, 'out.md');
    await writeFile(target, 'replace me');
    const result = await runCli([`${baseUrl}/rich-text/`, '-o', 'out.md', '--force']);
    assert.equal(result.code, 0, result.stderr);
    assert.match(await readFile(target, 'utf8'), /^# Synthetic Job\n/);
  });
});

describe('Failures', () => {
  for (const [label, args] of [
    ['no URL', []],
    ['several URLs', ['https://example.org/a', 'https://example.org/b']],
    ['an invalid URL', ['not-a-url']],
    ['a non-HTTP URL', ['ftp://example.org/job']],
    ['an unknown option', ['https://example.org/a', '--nope']],
  ]) {
    it(`exits with code 2 and shows the usage for ${label}`, async () => {
      const result = await runCli(args);
      assert.equal(result.code, 2);
      assert.match(result.stderr, /Usage: cern-job/);
    });
  }

  for (const [label, path, message] of [
    ['an HTTP error', '/unknown/', /HTTP 404/],
    ['a page that is not a job offer', '/not-a-job/', /not a CERN job offer/],
  ]) {
    it(`exits with code 1 and writes nothing for ${label}`, async () => {
      const result = await runCli([`${baseUrl}${path}`, '-o', 'out.md']);
      assert.equal(result.code, 1);
      assert.match(result.stderr, message);
      assert.equal(existsSync(join(workDir, 'out.md')), false);
    });
  }
});

describe('Help', () => {
  it('prints the usage on stdout and exits with code 0', async () => {
    const result = await runCli(['--help']);
    assert.equal(result.code, 0);
    assert.match(result.stdout, /Usage: cern-job/);
  });
});
