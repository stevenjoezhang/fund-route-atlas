import { siHsbc, siWise, siBinance, siOkx, siPaypal } from "simple-icons";
import type { AtlasNode } from "./types";

// These brand marks are presentation metadata, not evidence of a transfer.
const icons = { "p-hsbc-cn": siHsbc, "p-hsbc-hk": siHsbc, "p-wise": siWise,
  "p-binance": siBinance, "p-okx": siOkx, "p-paypal": siPaypal };

const assets: Record<string, string> = {
  'p-ibkr': 'ibkr-symbol', 'p-cib': 'cib', 'p-boc-cn': 'boc', 'p-boc-hk': 'boc',
  'p-icbc-cn': 'icbc', 'p-icbc-asia': 'icbc', 'p-cncb': 'cncb', 'p-ccb-cn': 'ccb',
  'p-ccb-hk': 'ccb', 'p-cmb': 'cmb', 'p-bocom': 'bocom', 'p-abc': 'abc',
  'p-sc-hk': 'standard', 'p-hangseng': 'hangseng', 'p-schwab': 'schwab',
  'p-za': 'za', 'p-kraken': 'kraken', 'p-ledger': 'ledger',
  'p-metamask': 'metamask', 'p-neverless': 'neverless', 'p-futu': 'futu',
  'p-tokenpocket': 'tokenpocket-official',
  'p-ant-hk': 'ant-hk',
  'p-tiger': 'tiger',
};

const bitmaps: Record<string, string> = {
  'p-welab': 'welab-bank-official.png',
  'p-fusion': 'fusion.jpg', 'p-airstar': 'airstar.jpg', 'p-pao': 'pao.jpg',
  'p-fsm': 'fsm.jpg', 'p-ifast': 'ifast.jpg', 'p-fiat24': 'fiat24.png',
  'p-myfin': 'myfin.jpg', 'p-victory': 'victory.png', 'p-longbridge': 'longbridge.jpg',
  'p-usmart': 'usmart.jpg', 'p-hafoo': 'hafoo.jpg',
};

export function logoNote(node: AtlasNode): string | null {
  const id = node.provider_id;
  if (id === 'p-airstar') return '原图使用天星银行名称；该银行于 2026 年升级为 EleBank，图中使用现品牌应用图标。';
  if (id === 'p-pao') return '原图使用 PAObank 名称；图中使用更名后的平安数字银行应用图标。';
  if (id === 'p-myfin') return '图标来自保加利亚 MyFin 应用；原图仅记载 MyFin，主体匹配仍待进一步核验。';
  if (id === 'p-boc-cn' || id === 'p-boc-hk' || id === 'p-icbc-cn' || id === 'p-icbc-asia' || id === 'p-ccb-cn' || id === 'p-ccb-hk' || id === 'p-hsbc-cn' || id === 'p-hsbc-hk') return '同集团账户可能共用品牌图形；不同地区账户和法律实体仍需区分。';
  if (id && bitmaps[id]) return id === 'p-welab' ? '使用汇立银行官网的银行品牌标识（位图）。' : '此标识为官网图标或应用图标（位图），不代表机构认可本项目。';
  return null;
}

export function logoFor(node: AtlasNode): string | null {
  if (node.provider_id && assets[node.provider_id]) return `/logos/${assets[node.provider_id]}.svg`;
  if (node.provider_id && bitmaps[node.provider_id]) return `/logos/${bitmaps[node.provider_id]}`;
  const icon = icons[node.provider_id as keyof typeof icons];
  if (!icon) return null;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#${icon.hex}" d="${icon.path}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
