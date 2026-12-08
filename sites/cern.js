import { listItems, normalizeSpace, richTextBlocks } from '../lib/markdown.js';

function conditionItems($) {
  const headline = $('.job-offer__conditions-top .item')
    .toArray()
    .map((item) => {
      const label = normalizeSpace($(item).find('strong').first().text());
      const value = normalizeSpace($(item).find('span').first().text());
      return value ? `${label} ${value}` : label;
    })
    .filter(Boolean);
  const table = $('.job-offer__conditions-table-item')
    .toArray()
    .flatMap((block) => {
      const items = $(block).find('ul').toArray().flatMap((list) => listItems($, list));
      const notice = normalizeSpace($(block).find('.notice').text());
      // Other blocks (e.g. "Medical hazard") need their heading: items alone lose their meaning.
      const prefix = $(block).hasClass('employment-conditions')
        ? ''
        : `${normalizeSpace($(block).find('h3').first().text())}: `;
      return [...items.map((item) => `${prefix}${item}`), ...(notice ? [notice] : [])];
    });
  return [...headline, ...table];
}

export default {
  id: 'cern',
  name: 'CERN',
  urlFormat: 'https://careers.cern/jobs/<offer>/',
  hosts: ['careers.cern'],
  path: /^\/jobs\/[^/]+\/?$/,

  extract($) {
    const header = $('.job-offer__header-infos');
    return {
      title: normalizeSpace($('h1.job-offer__title').text()),
      summary: [
        ['Reference', normalizeSpace(header.find('.ref').text())],
        ['Location', normalizeSpace(header.find('.location').text())],
        ['Application deadline', normalizeSpace(header.find('.before').text()).replace(/^Before\s+/, '')],
        ['Apply', header.find('a.apply').attr('href')],
      ],
      sections: [
        { heading: "What you'll do", blocks: richTextBlocks($, $('.job-offer__missions .content').toArray()) },
        { heading: 'Your responsibilities', items: listItems($, $('.job-offer__responsibilities ul').first()) },
        { heading: 'Your profile', items: listItems($, $('.job-offer__profile-list ul').first()) },
        { heading: 'Your skills', items: listItems($, $('.job-offer__skills ul').first()) },
        { heading: 'Conditions', items: conditionItems($) },
      ],
    };
  },
};
