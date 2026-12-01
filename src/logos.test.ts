import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { logoFor, logoNote } from './logos';
import type { Atlas, AtlasNode } from './types';

test('all explicitly identified providers have a local logo asset', () => {
  const atlas = JSON.parse(readFileSync(new URL('./data/atlas.json', import.meta.url), 'utf8')) as Atlas;
  const missing: string[] = [];
  for (const node of atlas.nodes.filter(n => n.provider_id)) {
    const url = logoFor(node);
    if (!url || (url.startsWith('/logos/') && !existsSync(new URL(`../public${url}`, import.meta.url)))) missing.push(node.id);
  }
  assert.deepEqual(missing, []);
});

test('unidentified groups do not get an invented brand mark', () => {
  assert.equal(logoFor({id:'group', label:'group', kind:'group', provider_id:null, jurisdiction:null, source_ids:[]} as AtlasNode), null);
});

test('brand corrections and historical caveats remain visible', () => {
  const base = {label:'', kind:'bank_account', jurisdiction:null, source_ids:[]};
  assert.equal(logoFor({...base,id:'ibkr',provider_id:'p-ibkr'}), '/logos/ibkr-symbol.svg');
  assert.equal(logoFor({...base,id:'welab',provider_id:'p-welab'}), '/logos/welab-bank-official.png');
  assert.match(logoNote({...base,id:'airstar',provider_id:'p-airstar'})!, /EleBank/);
  assert.match(logoNote({...base,id:'myfin',provider_id:'p-myfin'})!, /核验/);
});
