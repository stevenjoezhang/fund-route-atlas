import { mkdir, writeFile } from 'node:fs/promises';

// Explicit mappings only. Never infer identity from an institution's name.
const bank = 'https://raw.githubusercontent.com/cellier/bank-icon-cn/master/svg/';
const international = 'https://raw.githubusercontent.com/auraveni/global-bank-logos/main/assets/bank/international-bank/';
const web3 = 'https://raw.githubusercontent.com/0xa3k5/web3icons/main/packages/core/src/svgs/';
const selfhst = 'https://raw.githubusercontent.com/selfhst/icons/main/svg/';
const entries = {
  cib: bank + encodeURIComponent('兴业银行@0.5x.svg'),
  boc: bank + encodeURIComponent('中国银行@0.5x.svg'),
  icbc: bank + encodeURIComponent('中国工商银行@0.5x.svg'),
  cncb: bank + encodeURIComponent('中信银行@0.5x.svg'),
  ccb: bank + encodeURIComponent('中国建设银行@0.5x.svg'),
  cmb: bank + encodeURIComponent('招商银行@0.5x.svg'),
  bocom: bank + encodeURIComponent('交通银行@0.5x.svg'),
  abc: bank + encodeURIComponent('中国农业银行@0.5x.svg'),
  standard: international + 'standard.svg',
  schwab: selfhst + 'charles-schwab.svg',
  'ibkr-symbol': selfhst + 'interactive-brokers.svg',
  kraken: web3 + 'exchanges/branded/kraken.svg',
  ledger: web3 + 'wallets/branded/ledger.svg',
  metamask: web3 + 'wallets/branded/metamask.svg',
  za: 'https://cdn.zaticdn.com/if/ipage/prd/project/zati-header/assets/image/logo-40.svg',
  welab: 'https://raw.githubusercontent.com/hafidznoor/idn-finlogos/main/icons/welab-bank.svg',
  neverless: 'https://neverless.com/_next/static/media/colorLogoSmall.4923d468.svg',
  futu: 'https://www.companieslogo.com/img/orig/FUTU-8d0a8d57.svg',
  tiger: 'https://www.companieslogo.com/img/orig/TIGR-aebd64ee.svg',
  hangseng: 'https://www.hangseng.com/content/dam/wpb/hase/images/rwd/hslogo/HaseLogo_Compact_30px.svg',
  'ant-hk': 'https://gw.alipayobjects.com/zos/basement_prod/e9a88102-e0b4-49af-a4cb-e5498ba7bc67.svg',
};
await mkdir(new URL('../public/logos/', import.meta.url), { recursive: true });
for (const [name, url] of Object.entries(entries)) {
  const response = await fetch(url);
  if (!response.ok) throw Error(`${name}: HTTP ${response.status}`);
  const svg = await response.text();
  if (!/<svg[\s>]/i.test(svg) || /<script[\s>]|<image[\s>]|<foreignObject/i.test(svg)) throw Error(`${name}: not a safe standalone vector SVG`);
  await writeFile(new URL(`../public/logos/${name}.svg`, import.meta.url), svg);
  console.log(name, url);
}
