'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { IPWhois } = require('../dist/nodes/IPWhois/IPWhois.node.js');
const { IPWhoisApi } = require('../dist/credentials/IPWhoisApi.credentials.js');

function ctx(params, { key = '', answer = {}, seen = [] } = {}) {
  return {
    getInputData: () => [{ json: {} }],
    getNodeParameter: (name) => params[name],
    getNode: () => ({ name: 'IPWHOIS.net', type: 'ipwhois', typeVersion: 1, parameters: {} }),
    getCredentials: async () => (key ? { apiKey: key } : Promise.reject(new Error('none'))),
    continueOnFail: () => false,
    helpers: {
      httpRequest: async (req) => { seen.push({ req, auth: false }); return answer; },
      httpRequestWithAuthentication: async function (name, req) { seen.push({ req, auth: true }); return answer; },
    },
  };
}

test('lookup works without a key and returns the host object', async () => {
  const seen = [];
  const node = new IPWhois();
  const r = await node.execute.call(ctx({ operation: 'lookup', query: 'dns.google' }, { seen, answer: { success: true, host: { query: 'dns.google', server: { ip: '8.8.8.8' } } } }));
  assert.equal(r[0][0].json.server.ip, '8.8.8.8');
  assert.equal(seen[0].auth, false);
  assert.equal(seen[0].req.headers['X-Lookup-Host'], 'dns.google');
});

test('key operations refuse to run without a key', async () => {
  const node = new IPWhois();
  await assert.rejects(node.execute.call(ctx({ operation: 'blacklist', ip: '1.2.3.4' })), /needs an IPWHOIS.net API key/);
});

test('key operations use the credential and the right path', async () => {
  const seen = [];
  const node = new IPWhois();
  await node.execute.call(ctx({ operation: 'mac', mac: '00:1A:2B' }, { key: 'k', seen, answer: { success: true } }));
  assert.equal(seen[0].auth, true);
  assert.equal(seen[0].req.url, 'https://ipwhois.net/api/v1/mac/00%3A1A%3A2B');
});

test('asn operation uses the right path', async () => {
  const seen = [];
  const node = new IPWhois();
  await node.execute.call(ctx({ operation: 'asn', asn: 'AS15169' }, { key: 'k', seen, answer: { success: true } }));
  assert.equal(seen[0].req.url, 'https://ipwhois.net/api/v1/asn/15169');
});

test('descriptions are complete', () => {
  const d = new IPWhois().description;
  assert.equal(d.name, 'ipwhois');
  assert.ok(d.properties[0].options.every((o) => o.action));
  const c = new IPWhoisApi();
  assert.equal(c.authenticate.properties.headers['X-API-Key'], '={{$credentials.apiKey}}');
});
