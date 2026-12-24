import cern from './cern.js';
import ge from './ge.js';
import icrc from './icrc.js';
import ilo from './ilo.js';
import itu from './itu.js';
import unitar from './unitar.js';
import wipo from './wipo.js';

// Sites the tool has been trained on. To add one, see docs/new-site.md.
export const SITES = [cern, ge, unitar, itu, wipo, icrc, ilo];

export function findSite(url) {
  const { hostname, pathname, searchParams } = new URL(url);
  return SITES.find(
    (site) =>
      site.hosts.includes(hostname) &&
      site.path.test(pathname) &&
      Object.entries(site.params ?? {}).every(([name, pattern]) => pattern.test(searchParams.get(name) ?? '')),
  );
}
