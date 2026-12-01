import type {
  Atlas,
  AtlasNode,
  Claim,
  Filters,
  Projection,
  TransferEdge,
} from "./types";
export const SOURCE_META: Record<
  string,
  { code: string; name: string; color: string }
> = {
  m1: { code: "A1", name: "MAOMOMO · CNID", color: "#5365ba" },
  m13: { code: "A2", name: "MAOMOMO · 环球 1.3", color: "#5365ba" },
  dt: { code: "B", name: "DtDt666 · 胜利证券", color: "#c27438" },
  lu: { code: "C", name: "Lucy · 三级跳", color: "#297d8b" },
  sn: { code: "D", name: "Sniper · 原理图", color: "#8c619f" },
  ni: { code: "E", name: "Nico · 港美股", color: "#4f815c" },
};
export const aliases: Record<string, string> = {
  "us-stock-duplicate": "us-stock",
};
export const canonical = (id: string) => aliases[id] || id;
export const shortNames: Record<string, string> = {
  "hsbc-cn": "汇丰中国",
  "hsbc-hk": "汇丰香港",
  "boc-cn": "中国银行（内地）",
  "boc-hk": "中银香港",
  "icbc-cn": "工商银行（内地）",
  ibkr: "盈透 IBKR",
  schwab: "嘉信理财",
  "banks-m13": "信银 / 汇丰 / 中银",
  "banks-fsm": "汇丰 / 中银",
  virtual3: "众安 / 汇立 / 富融",
  "lu-hk": "香港银行示例",
  "sn-overseas": "境外银行（概括）",
  "payment-apps": "支付应用",
  "us-stock": "美股资产",
};
export const label = (n: AtlasNode) => shortNames[n.id] || n.label;
export const kindLabels: Record<string, string> = {
  bank_account: "银行账户",
  brokerage_account: "证券账户",
  payment_account: "支付账户",
  exchange_account: "交易所",
  wallet: "钱包",
  card_product: "卡产品",
  group: "集合",
  asset_market: "投资资产",
  cash_access: "取现",
  destination: "消费场景",
};
export function project(atlas: Atlas, filter: Filters): Projection {
  const merged = new Map<string, AtlasNode>();
  for (const n of atlas.nodes) {
    const id = canonical(n.id);
    const prev = merged.get(id);
    if (prev)
      prev.source_ids = [...new Set([...prev.source_ids, ...n.source_ids])];
    else merged.set(id, { ...n, id, source_ids: [...n.source_ids] });
  }
  const map = new Map<string, TransferEdge>();
  for (const c of atlas.claims) {
    if (c.kind !== "route" || !c.route || !filter.sources.includes(c.source_id))
      continue;
    const r = c.route;
    if (filter.asset && !r.assets.includes(filter.asset)) continue;
    const from = canonical(r.from_id),
      to = canonical(r.to_id),
      id = ["edge", from, to, r.operation, r.status].join("::");
    let e = map.get(id);
    if (!e) {
      e = {
        id,
        from,
        to,
        operation: r.operation,
        status: r.status,
        claims: [],
        sourceIds: [],
        assets: [],
        uncertain: false,
      };
      map.set(id, e);
    }
    e.claims.push(c);
    e.sourceIds = [...new Set([...e.sourceIds, c.source_id])];
    e.assets = [...new Set([...e.assets, ...r.assets])];
    e.uncertain = e.uncertain || c.extraction_confidence !== "high";
  }
  let edges = [...map.values()];
  let memberships = filter.memberships
    ? atlas.groups
        .filter((g) => g.source_ids.some((s) => filter.sources.includes(s)))
        .flatMap((g) =>
          g.members.map((member) => ({
            id: `member::${g.node_id}::${member}`,
            from: canonical(g.node_id),
            to: canonical(member),
            sourceIds: g.source_ids.filter((s) => filter.sources.includes(s)),
          })),
        )
    : [];
  if (filter.focus) {
    const focus = canonical(filter.focus);
    edges = edges.filter((e) => e.from === focus || e.to === focus);
    memberships = memberships.filter((e) => e.from === focus || e.to === focus);
  }
  // Searching highlights candidate accounts in the UI; it must not silently
  // invent new links or hide the provenance of retained edges.
  const used = new Set(edges.flatMap((e) => [e.from, e.to]));
  memberships = memberships.filter(
    (e) =>
      !filter.asset &&
      (used.has(e.from) ||
        used.has(e.to) ||
        filter.focus === e.from ||
        filter.focus === e.to),
  );
  for (const m of memberships) {
    used.add(m.from);
    used.add(m.to);
  }
  if (!filter.asset && !filter.focus)
    for (const n of merged.values())
      if (n.source_ids.some((s) => filter.sources.includes(s))) used.add(n.id);
  if (filter.focus && merged.has(filter.focus)) used.add(filter.focus);
  return {
    nodes: [...merged.values()].filter((n) => used.has(n.id)),
    edges,
    memberships,
    claimCount: edges.reduce((n, e) => n + e.claims.length, 0),
  };
}
export function relatedFacts(atlas: Atlas, claim: Claim): Claim[] {
  return (claim.route?.related_fact_ids || [])
    .map((id) => atlas.claims.find((c) => c.id === id))
    .filter((c): c is Claim => !!c);
}
export function formatCondition(
  v: Record<string, unknown> | null,
  nodes: AtlasNode[],
): string {
  if (!v) return "原图未注明";
  const keys: Record<string, string> = {
    assets: "币种",
    asset_not_in: "不含币种",
    direction: "方向",
    tier: "账户等级",
    investor_class: "投资者类别",
    rail: "通道",
    scope: "适用范围",
    cap_text: "上限",
    identity: "身份",
    asset_label: "资产名称",
  };
  const words: Record<string, string> = {
    both: "双向",
    unspecified_one_way: "单向，未注明哪一方向",
    outbound: "转出",
    free: "免费账户",
    professional: "专业投资者",
    retail: "普通投资者",
    all: "所有客户",
    partial_unspecified: "部分适用，未列明范围",
    mainland_China: "中国内地",
  };
  return Object.entries(v)
    .map(
      ([k, x]) =>
        `${keys[k] || k}：${
          Array.isArray(x)
            ? x
                .map((i) => {
                  const n = nodes.find((n) => n.id === i);
                  return n ? label(n) : String(i);
                })
                .join(k === "direction" ? " → " : " / ")
            : words[String(x)] || String(x)
        }`,
    )
    .join("；");
}
