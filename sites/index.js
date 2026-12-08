import cern from './cern.js';

// Sites the tool has been trained on. To add one, see docs/new-site.md.
export const SITES = [cern];

export function findSite(url) {
  const { hostname, pathname } = new URL(url);
  return SITES.find((site) => site.hosts.includes(hostname) && site.path.test(pathname));
}
