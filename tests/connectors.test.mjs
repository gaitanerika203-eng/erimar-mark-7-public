import test from 'node:test';
import assert from 'node:assert/strict';
import { connectorCatalog, readPublicRepository, readPublicFile } from '../src/connectors.mjs';

const jsonResponse = (data, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => data });
test('catalog only advertises GitHub as active and read-only', () => {
  assert.equal(connectorCatalog.find(x => x.id === 'github-public').status, 'active');
  assert.equal(connectorCatalog.find(x => x.id === 'github-public').access, 'read-only');
  assert.equal(connectorCatalog.find(x => x.id === 'erimar-private').status, 'disabled');
});
test('reads only allowlisted GitHub repository metadata', async () => {
  let called;
  const result = await readPublicRepository({ owner: 'octocat', repo: 'hello-world', fetchImpl: async (url, options) => { called = { url, options }; return jsonResponse({ name:'hello-world', full_name:'octocat/hello-world', html_url:'https://github.com/octocat/hello-world', default_branch:'main', private:false, stargazers_count:7, archived:false }); } });
  assert.equal(result.repository.full_name, 'octocat/hello-world');
  assert.equal(called.url, 'https://api.github.com/repos/octocat/hello-world');
  assert.equal(called.options.method, 'GET');
});
test('rejects malformed repo and path traversal before network', async () => {
  let called = false;
  const fetchImpl = async () => { called = true; return jsonResponse({}); };
  await assert.rejects(readPublicRepository({ owner:'../evil', repo:'x', fetchImpl }), /invalid_repository/);
  await assert.rejects(readPublicFile({ owner:'octocat', repo:'x', path:'../secret', fetchImpl }), /invalid_path/);
  assert.equal(called, false);
});
test('decodes a public text file', async () => {
  const encoded = Buffer.from('hello ERIMAR').toString('base64');
  const result = await readPublicFile({ owner:'octocat', repo:'hello-world', path:'README.md', fetchImpl: async () => jsonResponse({ type:'file', name:'README.md', path:'README.md', html_url:'https://github.com/octocat/hello-world/blob/main/README.md', size:12, content:encoded }) });
  assert.equal(result.file.content, 'hello ERIMAR');
});
test('maps GitHub not found and rate limit errors safely', async () => {
  await assert.rejects(readPublicRepository({ owner:'octocat', repo:'missing', fetchImpl:async()=>jsonResponse({},404) }), /public_repository_or_file_not_found/);
  await assert.rejects(readPublicRepository({ owner:'octocat', repo:'hello-world', fetchImpl:async()=>jsonResponse({},403) }), /github_rate_limited/);
});
