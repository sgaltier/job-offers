// Preloaded into the CLI by the tests (node --import): every request goes to the local test
// server instead of the real site, which receives the requested URL in the X-Original-Url header.
const realFetch = globalThis.fetch;
const server = process.env.TEST_SERVER_URL;

globalThis.fetch = (input, init = {}) =>
  realFetch(server, { ...init, headers: { ...init.headers, 'X-Original-Url': String(input) } });
