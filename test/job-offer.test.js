import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SITES, findSite } from '../sites/index.js';

const CLI = fileURLToPath(new URL('../job-offer.js', import.meta.url));
const LOCAL_FETCH = new URL('./helpers/local-fetch.js', import.meta.url).href;
const FIXTURES = fileURLToPath(new URL('./fixtures/', import.meta.url));

// Captured pages: test/fixtures/<site>/<name>.html is served at <url>, <name>.md is the expected file.
const REAL_PAGES = [
  ['cern', 'planning-engineer', 'https://careers.cern/jobs/ep-atl-po-2026-200-ld-2/'],
  ['cern', 'event-reconstruction-physicist', 'https://careers.cern/jobs/event-reconstruction-physicist/'],
  ['cern', 'short-term-internship', 'https://careers.cern/jobs/short-term-internship/'],
].map(([site, name, url]) => ({ site, name, url, fixture: join(FIXTURES, site, name) }));

const CERN = 'https://careers.cern/jobs';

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
  [`${CERN}/rich-text/`]: `${COMPLETE_HEADER}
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
  [`${CERN}/missing-parts/`]: `
    <h1 class="job-offer__title">Partial Job</h1>
    <div class="job-offer__missions"><div class="content"><p>Mission.</p></div></div>
    <div class="job-offer__responsibilities"><ul><li>Responsibility</li></ul></div>`,
  [`${CERN}/not-a-job/`]: '<html><body><h1>Welcome to CERN careers</h1></body></html>',
};

const requestedUrls = [];

const server = createServer((request, response) => {
  const url = request.headers['x-original-url'];
  requestedUrls.push(url);
  const realPage = REAL_PAGES.find((page) => page.url === url);
  const body = realPage ? readFileSync(`${realPage.fixture}.html`) : SYNTHETIC_PAGES[url];
  response.writeHead(body ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(body ?? 'Not found');
});

let serverUrl;
let workDir;
const workDirs = [];

function runCli(args) {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      ['--import', LOCAL_FETCH, CLI, ...args],
      { cwd: workDir, env: { ...process.env, TEST_SERVER_URL: serverUrl } },
      (error, stdout, stderr) => {
        resolve({ code: error ? error.code : 0, stdout, stderr });
      },
    );
  });
}

before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  serverUrl = `http://127.0.0.1:${server.address().port}/`;
});

after(async () => {
  server.close();
  await Promise.all(workDirs.map((dir) => rm(dir, { recursive: true, force: true })));
});

beforeEach(async () => {
  workDir = await mkdtemp(join(tmpdir(), 'job-offer-test-'));
  workDirs.push(workDir);
});

describe('Known sites', () => {
  for (const site of SITES) {
    it(`has at least one captured page for ${site.id}, matched by its profile`, () => {
      const pages = REAL_PAGES.filter((page) => page.site === site.id);
      assert.notEqual(pages.length, 0);
      for (const page of pages) assert.equal(findSite(page.url), site, page.url);
    });
  }
});

describe('Markdown generated from real job pages', () => {
  for (const { site, name, url, fixture } of REAL_PAGES) {
    it(`matches the expected file for ${site}/${name}`, async () => {
      const result = await runCli([url, '-o', 'out.md']);
      assert.equal(result.code, 0, result.stderr);
      assert.equal(result.stderr, '');
      // Tolerates expected files checked out with CRLF line endings.
      const expected = (await readFile(`${fixture}.md`, 'utf8')).replace(/\r\n/g, '\n');
      assert.equal(await readFile(join(workDir, 'out.md'), 'utf8'), expected);
    });
  }
});

describe('Rich text conversion', () => {
  it('converts inline formatting, entities, whitespace and lists', async () => {
    const result = await runCli([`${CERN}/rich-text/`, '-o', 'out.md']);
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
    const result = await runCli([`${CERN}/missing-parts/`, '-o', 'out.md']);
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
    const result = await runCli([`${CERN}/rich-text/`]);
    assert.equal(result.code, 0, result.stderr);
    assert.match(await readFile(join(workDir, 'Job description.md'), 'utf8'), /^# Synthetic Job\n/);
  });

  it('refuses to overwrite an existing file', async () => {
    const target = join(workDir, 'out.md');
    await writeFile(target, 'keep me');
    const result = await runCli([`${CERN}/rich-text/`, '-o', 'out.md']);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /already exists/);
    assert.equal(await readFile(target, 'utf8'), 'keep me');
  });

  it('overwrites an existing file with --force', async () => {
    const target = join(workDir, 'out.md');
    await writeFile(target, 'replace me');
    const result = await runCli([`${CERN}/rich-text/`, '-o', 'out.md', '--force']);
    assert.equal(result.code, 0, result.stderr);
    assert.match(await readFile(target, 'utf8'), /^# Synthetic Job\n/);
  });
});

describe('Unsupported job offers', () => {
  for (const [label, url] of [
    ['an unknown site', 'https://example.org/jobs/software-engineer/'],
    ['a look-alike host', 'https://careers.cern.example.org/jobs/software-engineer/'],
    ['the job list of a known site', `${CERN}/`],
    ['another page of a known site', 'https://careers.cern/about/'],
  ]) {
    it(`exits with code 3, lists the known offers and fetches nothing for ${label}`, async () => {
      const requestsBefore = requestedUrls.length;
      const result = await runCli([url, '-o', 'out.md']);
      assert.equal(result.code, 3);
      assert.match(result.stderr, /Unsupported job offer URL/);
      assert.match(result.stderr, /CERN: https:\/\/careers\.cern\/jobs\/<offer>\//);
      assert.equal(requestedUrls.length, requestsBefore);
      assert.equal(existsSync(join(workDir, 'out.md')), false);
    });
  }
});

describe('Failures', () => {
  for (const [label, args] of [
    ['no URL', []],
    ['several URLs', [`${CERN}/a/`, `${CERN}/b/`]],
    ['an invalid URL', ['not-a-url']],
    ['a non-HTTP URL', ['ftp://careers.cern/jobs/a/']],
    ['an unknown option', [`${CERN}/a/`, '--nope']],
  ]) {
    it(`exits with code 2 and shows the usage for ${label}`, async () => {
      const result = await runCli(args);
      assert.equal(result.code, 2);
      assert.match(result.stderr, /Usage: job-offer/);
    });
  }

  for (const [label, url, message] of [
    ['an HTTP error', `${CERN}/unknown/`, /HTTP 404/],
    ['a page that is not a job offer', `${CERN}/not-a-job/`, /not a CERN job offer/],
  ]) {
    it(`exits with code 1 and writes nothing for ${label}`, async () => {
      const result = await runCli([url, '-o', 'out.md']);
      assert.equal(result.code, 1);
      assert.match(result.stderr, message);
      assert.equal(existsSync(join(workDir, 'out.md')), false);
    });
  }
});

describe('Help', () => {
  it('prints the usage with the known offers on stdout and exits with code 0', async () => {
    const result = await runCli(['--help']);
    assert.equal(result.code, 0);
    assert.match(result.stdout, /Usage: job-offer/);
    assert.match(result.stdout, /CERN: https:\/\/careers\.cern\/jobs\/<offer>\//);
  });
});
