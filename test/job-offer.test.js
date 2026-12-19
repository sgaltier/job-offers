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
  ['ge', 'chef-service-relation-utilisateurs', 'https://www.ge.ch/offres-emploi-etat-geneve/liste-offres/2439'],
  ['ge', 'apprenti-agent-exploitation', 'https://www.ge.ch/offres-emploi-etat-geneve/liste-offres/634'],
  ['unitar', 'chief-ict-section', 'https://e-recruitment.unitar.org/vacancies/chief-information-and-communication-technology-section-p5-0'],
  ['itu', 'software-engineer', 'https://jobs.itu.int/job/Geneva-Software-Engineer/1376462955/'],
  ['icrc', 'ai-lead', 'https://careers.icrc.org/job/Geneva-%28GVA%29-AI-Lead-34575/1467663233/'],
  ['wipo', 'senior-innovation-portfolio-manager', 'https://wipo.taleo.net/careersection/wp_2/jobdetail.ftl?job=26333-FT_LT'],
].map(([site, name, url]) => ({
  site,
  name,
  url,
  // The URL the page is downloaded from, which some sites change.
  downloadUrl: findSite(url)?.downloadUrl?.(url) ?? url,
  fixture: join(FIXTURES, site, name),
}));

const CERN = 'https://careers.cern/jobs';
const GE = 'https://www.ge.ch/offres-emploi-etat-geneve/liste-offres';
const UNITAR = 'https://e-recruitment.unitar.org/vacancies';
const UNITAR_SIGN_IN = '/user/login';
const ITU = 'https://jobs.itu.int/job';
const WIPO = 'https://wipo.taleo.net/careersection/wp_2/jobdetail.ftl';
const ICRC = 'https://careers.icrc.org/job';

// A WIPO page: a script fills in the offer data, the description being encoded with escape().
function taleoPage(fields) {
  const quote = (text) => `'${text.replace(/'/g, "\\'")}'`;
  return `<html><body><script>
var _ftl = {
 requisitionDescriptionInterface: {
  descRequisition: {
   _hlid: [${Object.keys(fields).map((key) => quote(`reqlistitem.${key}`)).join(',')}],
  }
 },
 setup: function() {
  api.fillList('requisitionDescriptionInterface', 'descRequisition', [${Object.values(fields).map(quote).join(',')}]);
 }
};
</script></body></html>`;
}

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
  [`${GE}/1`]: `
    <div id="block-gech-front-page-title"><h1>Synthetic Geneva Job</h1></div>
    <div id="block-gech-front-content">
      <p class="text-label-large">Date de publication : 1 janvier 2030</p>
      <p><span class="text-label-large">Rémunération :</span> <a href="/scale">classe 10 | 11</a></p>
      <p><span class="text-label-large">Taux d'activité :</span> <span>100%</span></p>
      <p><span class="text-label-large">Type de contrat :</span> CDD</p>
      <p><span class="text-label-large">Délai d'inscription :</span> 31.01.2030</p>
      <p><span class="text-label-large">Entrée en fonction :</span> <span>Dès que possible</span></p>
      <div class="rich-content">
        <h2>Votre mission</h2>
        <div class="text-body-large">
          <p>A <strong>bold</strong> word and a <a href="https://example.org/x">link</a>.<br></p><p><br></p>
          <ul><li>&#8203;First
            &#160;item<br></li><li></li></ul>
        </div>
        <h2>Votre profil</h2>
        <div class="text-body-large"><div><strong>Formation</strong></div><div><ul><li>Master</li></ul>
          <div>Line one</div><div>Line two<br></div><div><br></div><div>Line three</div></div></div>
        <h2>Vos avantages</h2>
        <div class="text-body-large"><p><strong>A sentence in bold.</strong></p></div>
        <h2>Observations</h2>
        <div class="text-body-large"><p>Note.</p></div>
      </div>
    </div>
    <aside>
      <div><div>Auteur</div><div class="text-body-medium"><a href="/dept">Département,</a> <span>Office</span></div></div>
      <div><div>Mise à jour</div><div class="text-body-medium">2 janvier 2030</div></div>
    </aside>`,
  [`${UNITAR}/synthetic`]: `
    <div id="block-unitar-hr-page-title"><h1>Synthetic Consultant – NO-B</h1></div>
    <article class="node node--type-vacancy"><div class="content">
      <div class="vacancy-code"><span>C/2030/001</span></div>
      <div class="tags">
        <div class="field"><div class="field__label">Duty Station</div><div class="field__item">Home-based</div></div>
        <div class="field"><div class="field__label">Deadline for submission of applications</div>
          <div class="field__item"><time>31/01/2030</time></div><div class="field__label gmt-geneva-time"> GMT+1 (Geneva time) </div></div>
        <div class="field"><div class="field__label">Qualification requirements</div>
          <div class="field__items"><div class="field__item">Master</div><div class="field__item">PhD</div></div></div>
      </div>
      <div class="description"><div class="field--name-field-paragraphs">
        <div class="paragraph paragraph--type--section-text">
          <div class="field--name-field-description"><p>The Institute’s “mission”.</p></div>
        </div>
        <div class="paragraph paragraph--type--section-text">
          <div class="field--name-field-name">Background:</div>
          <div class="field--name-field-description"><p>&nbsp;</p><p>Context&nbsp;text.</p></div>
        </div>
        <div class="paragraph paragraph--type--section-text">
          <div class="field--name-field-name">Accountabilities:</div>
          <div class="field--name-field-description">
            <ol><li><strong>Area</strong><ul><li>First duty.</li><li>Last duty.</li></ul></li></ol>
          </div>
        </div>
        <div class="paragraph paragraph--type--section-text">
          <div class="field--name-field-name">Competencies:</div>
          <div class="field--name-field-description"><ul><li><strong>Vision:</strong> Sees far.</li><li><strong>Leadership:</strong> Leads.</li></ul></div>
        </div>
      </div></div>
      <div class="requirements"><div class="card"><div class="card-header"> Minimum requirements </div>
        <div class="card-body"><p><strong>Education</strong>:</p><ul><li>A degree.</li><li>A <em>certificate</em>.</li></ul></div></div></div>
      <div class="field--name-field-how-to-apply"><div class="field__item">
        <p><em>Apply online.</em></p><p>See the <a href="https://example.org/faq">FAQ</a>.</p>
      </div></div>
    </div></article>`,
  [`${UNITAR}/signed-out`]: 'redirect',
  [`${ICRC}/Geneva-Synthetic-Delegate-99999/1/`]: `
    <meta property="og:title" content="Synthetic Delegate">
    <div class="jobDisplayShell">
      <meta itemprop="streetAddress" content="Geneva (GVA), CH, 99999">
      <div class="jobDisplay"><div class="jobColumnOne"><span class="jobdescription"><div>
        <div><div><h2><b>What We Do</b></h2></div><div><p></p><p>We <strong>help</strong>. The <a href="/x">ICRC</a> launched the Synthetic (SYN) Reform Programme.</p></div></div>
        <div><div><h2>Purpose of the Position</h2></div><div><p>The delegate reports to the Head of Unit.</p><p><span>first line</span><br><span>second line</span></p></div></div>
        <div><div><h2>Main Duties</h2></div><div><p><strong>1. Plan</strong></p><ul><li>Plan.</li><li>Report</li></ul></div></div>
        <div><div><h2>.</h2></div><div><p><strong>Please note: this is a long sentence in bold.</strong></p></div></div>
        <div><div><h2>Desired Profile</h2></div><div><ul><li>A degree.</li></ul></div></div>
        <div><div><h2>Additional information</h2></div><div>
          <ul><li>Location : Geneva, Switzerland</li><li>Working rate: 80%</li><li><strong>Application deadline: 31 January 2030</strong></li>
            <li>Gross Monthly Salary: CHF 5'000</li><li>Not a fact</li></ul>
          <p>We value diversity.</p><p>Apply now!</p>
        </div></div>
        <div><div><h2>Our values</h2></div><div><p>Values, see this <a href="/values">page</a>.</p></div></div>
      </div></span></div>
      <div class="jobColumnTwo">
        <div class="joblayouttoken"><span class="joblayouttoken-label">Location: </span><span>Geneva (GVA)</span></div>
        <div class="joblayouttoken"><span class="joblayouttoken-label">Job Family: </span><span>Protection\uFFA0</span></div>
        <div class="joblayouttoken"><h1><span class="joblayouttoken-label">Title: </span><span>Synthetic Delegate</span></h1></div>
        <div class="cubeHowApply"><h4><strong>How to Apply?</strong></h4><p>Read the <a href="/pre">pre requisites</a></p></div>
      </div></div>
    </div>`,
  // Downloaded with the Geneva time zone, whatever the time zone of the URL.
  [`${WIPO}?job=1&tzname=Europe%2FZurich`]: taleoPage({
    title: "Synthetic Officer's Post",
    contestnumber: '1',
    G170205120713: 'Example Data Division, Bureau Department',
    G20105120713: 'P2',
    postingdate: '01-Jan-2030',
    unpostingdate: '31-Jan-2030, 11:59:00 PM',
    primarylocation: 'CH-Geneva',
    description: `!*!${escape(`
      <p><span><strong>IMPORTANT NOTICE</strong>: read this.</span></p>
      <p>&nbsp;</p>
      <p>This post is a temporary post.</p>
      <div><p><strong>1. </strong><strong>Organizational Context</strong></p></div>
      <p>a. <strong>Organizational Setting</strong></p>
      <p>The post is in the Example Data Division (EDD). It works under the supervision of the Chief, Example Data Division.</p>
      <div><p><strong>2.</strong> <strong>Duties</strong></p></div>
      <p>The incumbent will:</p>
      <p><span><strong>a.</strong></span><span> Planning &amp; Delivery: Plan the work.</span></p>
      <p><strong>b.</strong> Report</p>
      <div><p><strong>3. Requirements</strong></p></div>
      <p><strong>Education (Essential)</strong></p>
      <p>A degree.<br><br>Or <em>equivalent</em>.</p>
      <p><strong>Language (Essential)</strong></p>
      <p>English.</p>
      <p><strong>Job Related Competencies (Essential)</strong></p>
      <p>Analysis: Analyses things.<br>Planning: Plans them.</p>
      <div><p><strong>4. Organizational Competencies</strong></p></div>
      <p>1.   Communicating.</p>
      <p>2.   Producing results.</p>
      <div><p><b><strong>5. Inform</strong></b><b><strong>ation</strong></b></p></div>
      <p><b><strong><u>Mobility:</u></strong></b> Staff may <strong>move</strong>.</p>
      <p><strong><u>Annual salary</u>:</strong></p>
      <div align="center"><table><tr><td><p><b>P2</b></p></td><td> </td></tr>
        <tr><td>Annual salary</td><td>$1,000</td></tr><tr><td>Total Salary</td><td>$1,500</td></tr>
        <tr><td colspan="2">Currency USD</td></tr></table></div>
      <p>* See the <a href="https://example.org/rules">WIPO’s rules</a></p>
      <p>____</p>
      <p>Observation.</p>`)}`,
  }),
  [`${ITU}/Geneva-Synthetic-Officer/1/`]: `
    <meta property="og:title" content="Synthetic Officer">
    <div class="jobDisplayShell"><span class="jobdescription">
      <p>INTERNATIONAL TELECOMMUNICATION UNION</p>
      <p><em>ITU connects the world.</em></p>
      <p><strong>Synthetic Officer</strong></p>
      <p><strong>Vacancy notice no:</strong> 9999<br><strong>Sector:</strong> SB<br><strong>Department:</strong> Regional Offices</p>
      <p><strong>Position number:</strong> [[positionNumber]]<br><strong>Application deadline (Midnight Geneva Time):</strong> 31 January 2030</p>
      <p>ORGANIZATIONAL UNIT</p>
      <p>The Synthetic Bureau (SB) does things.</p>
      <div>
        <div><div><h2>ORGANIZATIONAL CONTEXT</h2></div><div><p>The post is in the Example Data Division (EDD) of the Bureau.</p></div></div>
        <div><div><h2>DUTIES AND RESPONSIBILITIES</h2></div><div><ul><li>Plan.</li><li>Report</li><li>Coordinate the following:</li><li>Review.</li></ul></div></div>
        <div><div><h2>CORE COMPETENCIES</h2></div><div><p>Applying Expertise; Effective Communication; Results-Focused, and; Teamwork.</p></div></div>
        <div><div><h2>FUNCTIONAL COMPETENCIES</h2></div><div><div>Analysis</div><div>Planning</div></div></div>
        <div><div><h2>DUTIES AND RESPONSIBILITIES (continuation)</h2></div><div><p>Other duties.</p></div></div>
        <div><div><h2>TECHNICAL COMPETENCIES</h2></div><div>
          <p>Core skills (essential):</p><ul><li>Python.</li><li>SQL.</li></ul>
          <p>The following would be an advantage:</p><ul><li>C++.</li></ul>
        </div></div>
        <div><div><h2>QUALIFICATIONS REQUIRED</h2></div><div>
          <p><strong>Education: </strong></p><p>• Master degree.<br>• Or equivalent.</p>
          <p><strong>Experience:</strong></p><p>Five years. A Doctorate counts. A Doctorate counts.</p>
        </div></div>
        <div><div><h2>BENEFITS AND ENTITLEMENTS</h2></div><div>
          <p>Annual salary from <strong>$ 1,000</strong> + post adjustment <strong>$ 500</strong></p>
          <p>See <a href="https://example.org/offer">What We Offer</a></p>
        </div></div>
      </div>
      <p>INFORMATION ON RECRUITMENT PROCESS</p>
      <p>Apply online.</p>
    </span></div>`,
};

const requestedUrls = [];
const requestedCookies = [];

const server = createServer((request, response) => {
  const url = request.headers['x-original-url'];
  requestedUrls.push(url);
  requestedCookies.push(request.headers.cookie);
  if (request.url.startsWith(UNITAR_SIGN_IN)) {
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    response.end('<html><body><h1>Log in</h1></body></html>');
    return;
  }
  if (SYNTHETIC_PAGES[url] === 'redirect') {
    response.writeHead(302, { Location: `${UNITAR_SIGN_IN}?destination=${new URL(url).pathname}` });
    response.end();
    return;
  }
  const realPage = REAL_PAGES.find((page) => page.downloadUrl === url);
  const body = realPage ? readFileSync(`${realPage.fixture}.html`) : SYNTHETIC_PAGES[url];
  response.writeHead(body ? 200 : 404, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(body ?? 'Not found');
});

let serverUrl;
let workDir;
const workDirs = [];

function runCli(args, env = {}) {
  return new Promise((resolve) => {
    execFile(
      process.execPath,
      ['--import', LOCAL_FETCH, CLI, ...args],
      { cwd: workDir, env: { ...process.env, UNITAR_COOKIE: '', ...env, TEST_SERVER_URL: serverUrl } },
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

describe('State of Geneva layout', () => {
  it('renders the summary table, separators, subheadings and plain text, and warns about the missing location', async () => {
    const result = await runCli([`${GE}/1`, '-o', 'out.md']);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stderr, /field "Lieu de travail" not found/);
    assert.match(result.stderr, /section "Lieu de travail" not found/);
    assert.equal(
      await readFile(join(workDir, 'out.md'), 'utf8'),
      [
        '# Synthetic Geneva Job',
        `> **Source :** [ge.ch – Offres d'emploi de l'État de Genève, offre n° 1](${GE}/1)`,
        [
          '## En bref',
          '',
          '| Élément | Détail |',
          '|---|---|',
          '| **Date de publication** | 1 janvier 2030 |',
          '| **Rémunération** | classe 10 \\| 11 |',
          "| **Taux d'activité** | 100% |",
          '| **Type de contrat** | CDD |',
          "| **Délai d'inscription** | 31.01.2030 |",
          '| **Entrée en fonction** | Dès que possible |',
          '| **Auteur** | Département, Office |',
          '| **Mise à jour** | 2 janvier 2030 |',
        ].join('\n'),
        '---',
        '## Votre mission',
        'A bold word and a link.',
        '- First item',
        '---',
        '## Votre profil',
        '### Formation',
        '- Master',
        'Line one\nLine two',
        'Line three',
        '---',
        '## Vos avantages',
        'A sentence in bold.',
        '---',
        '## Observations',
        'Note.\n',
      ].join('\n\n'),
    );
  });
});

describe('UNITAR layout', () => {
  it('regroups the paragraphs, renders subheadings and lists, and warns about the missing facts', async () => {
    const result = await runCli([`${UNITAR}/synthetic`, '-o', 'out.md']);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stderr, /field "Grade" not found/);
    assert.match(result.stderr, /field "Category of position" not found/);
    assert.match(result.stderr, /section "Special Notice" not found/);
    assert.equal(
      await readFile(join(workDir, 'out.md'), 'utf8'),
      [
        '# Synthetic Consultant – NO-B',
        `> **Source :** [e-recruitment.unitar.org – UNITAR e-recruitment, vacancy C/2030/001](${UNITAR}/synthetic)`,
        [
          '## At a glance',
          '',
          '| Item | Detail |',
          '|---|---|',
          '| **Vacancy number** | C/2030/001 |',
          '| **Deadline for submission of applications** | 31/01/2030 (GMT+1, Geneva time) |',
          '| **Qualification requirements** | Master, PhD |',
          '| **Duty Station** | Home-based |',
        ].join('\n'),
        '---',
        '## Description of the vacancy',
        "The Institute's \"mission\".",
        '### Background',
        'Context text.',
        '---',
        '## Accountabilities',
        '### Area',
        '- First duty;\n- Last duty.',
        '---',
        '## Your profile',
        '### Minimum requirements',
        '#### Education',
        '- A degree;\n- A *certificate*.',
        '### Competencies',
        '- **Vision:** Sees far.\n- **Leadership:** Leads.',
        '---',
        '## How to apply',
        'Apply online.',
        'See the [FAQ](https://example.org/faq).',
        '---',
        '## Duty Station',
        'Home-based\n',
      ].join('\n\n'),
    );
  });
});

describe('ITU layout', () => {
  it('reads the fields, regroups the parts, renders subheadings and lists, and warns about the missing facts', async () => {
    const result = await runCli([`${ITU}/Geneva-Synthetic-Officer/1/`, '-o', 'out.md']);
    assert.equal(result.code, 0, result.stderr);
    assert.match(result.stderr, /field "Position number" not found/);
    assert.match(result.stderr, /field "Grade" not found/);
    assert.match(result.stderr, /section "Duty Station" not found/);
    assert.equal(
      await readFile(join(workDir, 'out.md'), 'utf8'),
      [
        '# Synthetic Officer',
        `> **Source :** [jobs.itu.int – ITU Careers, vacancy notice no. 9999](${ITU}/Geneva-Synthetic-Officer/1/)`,
        [
          '## At a glance',
          '',
          '| Item | Detail |',
          '|---|---|',
          '| **Organization** | International Telecommunication Union (ITU) |',
          '| **Vacancy notice no.** | 9999 |',
          '| **Sector** | SB (Synthetic Bureau) |',
          '| **Department** | Regional Offices |',
          '| **Division** | Example Data Division (EDD) |',
          '| **Application deadline** | 31 January 2030 (Midnight Geneva Time) |',
          '| **Annual salary** | From $ 1,000 + post adjustment $ 500 |',
        ].join('\n'),
        '---',
        '## About ITU',
        'ITU connects the world.',
        '### Organizational Unit',
        'The Synthetic Bureau (SB) does things.',
        '### Organizational Context',
        'The post is in the Example Data Division (EDD) of the Bureau.',
        '---',
        '## Duties and Responsibilities',
        '- Plan;\n- Report;\n- Coordinate the following:\n- Review.',
        'Other duties.',
        '---',
        '## Your profile',
        '### Qualifications Required',
        '#### Education',
        '- Master degree;\n- Or equivalent.',
        '#### Experience',
        'Five years. A Doctorate counts.',
        '### Core Competencies',
        '- Applying Expertise;\n- Effective Communication;\n- Results-Focused;\n- Teamwork.',
        '### Functional Competencies',
        '- Analysis;\n- Planning.',
        '### Technical Competencies',
        '#### Core skills (essential)',
        '- Python;\n- SQL.',
        'The following would be an advantage:',
        '- C++.',
        '---',
        '## Benefits and Entitlements',
        'Annual salary from **$ 1,000** + post adjustment **$ 500**',
        'See What We Offer',
        '---',
        '## Information on Recruitment Process',
        'Apply online.\n',
      ].join('\n\n'),
    );
  });
});

describe('WIPO layout', () => {
  it('reads the page data, regroups the parts, renders subheadings, lists and the salary table, and warns about the missing facts', async () => {
    const result = await runCli([`${WIPO}?job=1&tz=GMT-05%3A00`, '-o', 'out.md']);
    assert.equal(result.code, 0, result.stderr);
    assert.equal(requestedUrls.at(-1), `${WIPO}?job=1&tzname=Europe%2FZurich`);
    assert.match(result.stderr, /field "Contract duration" not found/);
    assert.match(result.stderr, /field "Total annual salary" not found/);
    assert.match(result.stderr, /field "Sector" not found/);
    assert.equal(
      await readFile(join(workDir, 'out.md'), 'utf8'),
      [
        "# Synthetic Officer's Post",
        `> **Source :** [wipo.taleo.net – WIPO Staff Recruitment, vacancy 1](${WIPO}?job=1)`,
        [
          '## At a glance',
          '',
          '| Item | Detail |',
          '|---|---|',
          '| **Organization** | World Intellectual Property Organization (WIPO) |',
          '| **Vacancy reference** | 1 |',
          '| **Grade** | P2 |',
          '| **Type of post** | Temporary post |',
          '| **Publication date** | 01-Jan-2030 |',
          '| **Application deadline** | 31-Jan-2030, 11:59:00 PM (Geneva time) |',
          '| **Division** | Example Data Division (EDD) |',
          '| **Department** | Bureau Department |',
          '| **Reporting to** | Chief, Example Data Division |',
          '| **Duty station** | CH-Geneva |',
        ].join('\n'),
        '> **Important notice:** read this.',
        '---',
        '## Organizational Context',
        '### Organizational Setting',
        'The post is in the Example Data Division (EDD). It works under the supervision of the Chief, Example Data Division.',
        '---',
        '## Duties',
        'The incumbent will:',
        '- **Planning & Delivery:** Plan the work;\n- Report.',
        '---',
        '## Your profile',
        '### Requirements',
        '#### Education (Essential)',
        '- A degree;\n- Or equivalent.',
        '#### Language (Essential)',
        '- English.',
        '### Job Related Competencies (Essential)',
        '- **Analysis:** Analyses things;\n- **Planning:** Plans them.',
        '### Organizational Competencies',
        '1. Communicating.\n2. Producing results.',
        '---',
        '## Information',
        '### Mobility',
        'Staff may move.',
        '### Annual Salary',
        '| Grade | Annual salary | Total salary | Currency |\n|---|---|---|---|\n| P2 | $1,000 | $1,500 | USD |',
        "\\* See the [WIPO's rules](https://example.org/rules)",
        '---',
        '## Observations',
        'Observation.',
        '---',
        '## Duty Station',
        'CH-Geneva\n',
      ].join('\n\n'),
    );
  });
});

describe('ICRC layout', () => {
  it('reads the side column and the facts, regroups the parts, renders subheadings and lists, and warns about the missing facts', async () => {
    const result = await runCli([`${ICRC}/Geneva-Synthetic-Delegate-99999/1/`, '-o', 'out.md']);
    assert.equal(result.code, 0, result.stderr);
    for (const field of ['Type of contract', 'Length of assignment', 'Start date', 'Recruiter']) {
      assert.match(result.stderr, new RegExp(`field "${field}" not found`));
    }
    assert.equal(
      await readFile(join(workDir, 'out.md'), 'utf8'),
      [
        '# Synthetic Delegate',
        `> **Source :** [careers.icrc.org – ICRC Careers, Synthetic Delegate (99999)](${ICRC}/Geneva-Synthetic-Delegate-99999/1/)`,
        [
          '## At a glance',
          '',
          '| Item | Detail |',
          '|---|---|',
          '| **Organization** | International Committee of the Red Cross (ICRC) |',
          '| **Title** | Synthetic Delegate |',
          '| **Job family** | Protection |',
          '| **Programme** | Synthetic (SYN) Reform Programme |',
          '| **Reporting to** | Head of Unit |',
          '| **Activity rate** | 80% |',
          '| **Application deadline** | 31 January 2030 |',
          "| **Gross monthly salary** | CHF 5'000 |",
          '| **Location** | Geneva (GVA), Switzerland |',
        ].join('\n'),
        '---',
        '## What We Do',
        'We **help**. The ICRC launched the Synthetic (SYN) Reform Programme.',
        '### Purpose of the Position',
        'The delegate reports to the Head of Unit.',
        '- first line;\n- second line.',
        '---',
        '## Main Duties',
        '### 1. Plan',
        '- Plan;\n- Report.',
        '**Please note: this is a long sentence in bold.**',
        '---',
        '## Your profile',
        '### Desired Profile',
        '- A degree.',
        '---',
        '## Our Values',
        'Values, see this page.',
        '- Not a fact.',
        'We value diversity.',
        '---',
        '## How to Apply',
        'Read the pre requisites',
        'Apply now!',
        '---',
        '## Location',
        'Geneva (GVA), Switzerland\n',
      ].join('\n\n'),
    );
  });
});

describe('Pages that require signing in', () => {
  it('sends the session cookie of the site', async () => {
    const result = await runCli([`${UNITAR}/synthetic`, '-o', 'out.md'], { UNITAR_COOKIE: 'SSESS1=abc' });
    assert.equal(result.code, 0, result.stderr);
    assert.equal(requestedCookies.at(-1), 'SSESS1=abc');
  });

  it('sends no cookie to other sites', async () => {
    const result = await runCli([`${CERN}/rich-text/`, '-o', 'out.md'], { UNITAR_COOKIE: 'SSESS1=abc' });
    assert.equal(result.code, 0, result.stderr);
    assert.equal(requestedCookies.at(-1), undefined);
  });

  it('exits with code 1 and writes nothing when redirected to the sign-in page', async () => {
    const result = await runCli([`${UNITAR}/signed-out`, '-o', 'out.md']);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /require signing in\. Set UNITAR_COOKIE .* use --html/);
    assert.equal(existsSync(join(workDir, 'out.md')), false);
  });

  it('reads a page saved from the browser with --html, without downloading it', async () => {
    const page = REAL_PAGES.find(({ site }) => site === 'unitar');
    const requestsBefore = requestedUrls.length;
    const result = await runCli([page.url, '--html', `${page.fixture}.html`, '-o', 'out.md']);
    assert.equal(result.code, 0, result.stderr);
    assert.equal(requestedUrls.length, requestsBefore);
    const expected = (await readFile(`${page.fixture}.md`, 'utf8')).replace(/\r\n/g, '\n');
    assert.equal(await readFile(join(workDir, 'out.md'), 'utf8'), expected);
  });

  it('exits with code 1 and writes nothing when the --html file is missing', async () => {
    const result = await runCli([`${UNITAR}/synthetic`, '--html', 'missing.html', '-o', 'out.md']);
    assert.equal(result.code, 1);
    assert.match(result.stderr, /ENOENT/);
    assert.equal(existsSync(join(workDir, 'out.md')), false);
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
    ['the State of Geneva job list', GE],
    ['a State of Geneva offer without "www."', 'https://ge.ch/offres-emploi-etat-geneve/liste-offres/2439'],
    ['the UNITAR job list', UNITAR],
    ['the UNITAR sign-in page', 'https://e-recruitment.unitar.org/user/login'],
    ['the ITU job search', 'https://jobs.itu.int/search/'],
    ['an ITU offer without its number', `${ITU}/Geneva-Software-Engineer/`],
    ['the ICRC job list', 'https://careers.icrc.org/go/All-Jobs/3807301/'],
    ['an ICRC offer without its number', `${ICRC}/Geneva-%28GVA%29-AI-Lead-34575/`],
    ['the WIPO job list', 'https://wipo.taleo.net/careersection/wp_2/jobsearch.ftl'],
    ['a WIPO offer without its number', WIPO],
    ['a WIPO offer of another career section', 'https://wipo.taleo.net/careersection/wp_1/jobdetail.ftl?job=26333-FT_LT'],
  ]) {
    it(`exits with code 3, lists the known offers and fetches nothing for ${label}`, async () => {
      const requestsBefore = requestedUrls.length;
      const result = await runCli([url, '-o', 'out.md']);
      assert.equal(result.code, 3);
      assert.match(result.stderr, /Unsupported job offer URL/);
      assert.match(result.stderr, /CERN: https:\/\/careers\.cern\/jobs\/<offer>\//);
      assert.match(result.stderr, /State of Geneva: https:\/\/www\.ge\.ch\/offres-emploi-etat-geneve\/liste-offres\/<number>/);
      assert.match(result.stderr, /UNITAR: https:\/\/e-recruitment\.unitar\.org\/vacancies\/<vacancy>/);
      assert.match(result.stderr, /ITU: https:\/\/jobs\.itu\.int\/job\/<title>\/<number>\//);
      assert.match(result.stderr, /ICRC: https:\/\/careers\.icrc\.org\/job\/<title>\/<number>\//);
      assert.match(result.stderr, /WIPO: https:\/\/wipo\.taleo\.net\/careersection\/wp_2\/jobdetail\.ftl\?job=<number>/);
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
