import { useMemo, useState, useEffect, useRef } from "react";
import {
  Network,
  Search,
  SlidersHorizontal,
  Layers3,
  List,
  Focus,
  ChevronRight,
  X,
  ExternalLink,
  FileImage,
  BookOpen,
  ArrowLeftRight,
  Check,
  PanelLeftClose,
} from "lucide-react";
import raw from "./data/atlas.json";
import { logoNote } from "./logos";
import type { Atlas, Filters, Selection, Claim, TransferEdge } from "./types";
import {
  project,
  label,
  canonical,
  SOURCE_META,
  kindLabels,
  relatedFacts,
  formatCondition,
} from "./model";
import Graph from "./Graph";
const atlas = raw as Atlas;
const nodeMap = new Map(atlas.nodes.map((n) => [n.id, n]));
const name = (id: string) => {
  const n = nodeMap.get(id);
  return n ? label(n) : id;
};
const assets = [
  ...new Set(atlas.claims.flatMap((c) => c.route?.assets || [])),
].sort();
const defaultFilters: Filters = {
  sources: atlas.sources.map((s) => s.id),
  asset: "",
  search: "",
  focus: "ibkr",
  memberships: true,
};
function initial(): Filters {
  try {
    const saved = JSON.parse(
      localStorage.getItem("fund-atlas-filters") || "null",
    );
    if (saved && Array.isArray(saved.sources))
      return {
        ...defaultFilters,
        sources: saved.sources.filter((s: string) => !!SOURCE_META[s]),
        asset: assets.includes(saved.asset) ? saved.asset : "",
        focus: nodeMap.has(saved.focus) ? saved.focus : null,
        memberships: saved.memberships !== false,
      };
  } catch {
    /* Invalid saved preferences use defaults. */
  }
  return defaultFilters;
}
function SourceBadge({ id }: { id: string }) {
  const s = SOURCE_META[id];
  return (
    <span
      className="source-badge"
      style={{ "--source-color": s.color } as React.CSSProperties}
      title={s.name}
    >
      {s.code}
    </span>
  );
}
function ClaimCard({
  claim,
  onImage,
}: {
  claim: Claim;
  onImage: (s: string) => void;
}) {
  const source = atlas.sources.find((s) => s.id === claim.source_id)!;
  const r = claim.route;
  return (
    <article className="claim-card">
      <div className="claim-title">
        <SourceBadge id={source.id} />
        <strong>{SOURCE_META[source.id].name}</strong>
        <button
          className="icon-button"
          title="查看原图"
          aria-label={`查看 ${SOURCE_META[source.id].name} 原图`}
          onClick={() => onImage(source.id)}
        >
          <FileImage size={17} />
        </button>
      </div>
      <div className="claim-date">
        {source.published_date || "日期未注明"}
        {source.source_status === "author_withdrawn_as_outdated" && (
          <span className="archived">已撤下旧图</span>
        )}
      </div>
      <p className="claim-text">{claim.observation_text}</p>
      {r && (
        <dl className="claim-fields">
          <div>
            <dt>币种</dt>
            <dd>{r.assets.join(" / ") || "未注明"}</dd>
          </div>
          <div>
            <dt>通道</dt>
            <dd>{r.rails.join(" / ") || "未注明"}</dd>
          </div>
          {r.conditions && (
            <div className="full">
              <dt>条件</dt>
              <dd>{formatCondition(r.conditions, atlas.nodes)}</dd>
            </div>
          )}
        </dl>
      )}
      {relatedFacts(atlas, claim).map((f) => (
        <div className="related-fact" key={f.id}>
          <p>{f.observation_text}</p>
          {f.fact?.conditions && (
            <small>{formatCondition(f.fact.conditions, atlas.nodes)}</small>
          )}
        </div>
      ))}
      <div className="claim-bottom">
        <span>
          {claim.extraction_confidence === "high" ? "转录把握高" : "转录需复核"}{" "}
          · 未核验
        </span>
        <a href={source.urls[0]} target="_blank" rel="noreferrer">
          原文 <ExternalLink size={12} />
        </a>
      </div>
    </article>
  );
}
function ImageDialog({
  sourceId,
  onClose,
}: {
  sourceId: string;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    s = atlas.sources.find((s) => s.id === sourceId)!;
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="image-dialog"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="dialog-head">
        <div>
          <h2>{s.title}</h2>
          <p>
            {s.author} · {s.published_date || "日期未注明"}
          </p>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="关闭原图">
          <X />
        </button>
      </div>
      <img src={`/sources/${s.files[0].path.split("/").pop()}`} alt={s.title} />
      <p className="image-caption">
        原始图片 · 保留作者历史表述，未更新为当前政策
      </p>
    </dialog>
  );
}
export default function App() {
  const [filters, setFilters] = useState<Filters>(initial),
    [selection, setSelection] = useState<Selection>({
      kind: "node",
      id: "ibkr",
    }),
    [view, setView] = useState<"map" | "list">("map"),
    [image, setImage] = useState<string | null>(null),
    [showSidebar, setShowSidebar] = useState(false),
    [showSources, setShowSources] = useState(false);
  const projection = useMemo(
    () => project(atlas, filters),
    [filters.sources, filters.asset, filters.focus, filters.memberships],
  );
  useEffect(() => {
    localStorage.setItem("fund-atlas-filters", JSON.stringify(filters));
  }, [filters]);
  useEffect(() => {
    if (
      selection &&
      !(selection.kind === "node" ? projection.nodes : projection.edges).some(
        (x) => x.id === selection.id,
      )
    )
      setSelection(null);
  }, [projection, selection]);
  const allProjection = useMemo(
    () => project(atlas, { ...filters, focus: null }),
    [filters.sources, filters.asset, filters.memberships],
  );
  const matches = allProjection.nodes.filter(
    (n) =>
      label(n).toLowerCase().includes(filters.search.toLowerCase()) ||
      n.label.toLowerCase().includes(filters.search.toLowerCase()),
  );
  const selectedEdge =
    selection?.kind === "edge"
      ? projection.edges.find((e) => e.id === selection.id)
      : undefined;
  const selectedNode =
    selection?.kind === "node"
      ? projection.nodes.find((n) => n.id === selection.id)
      : undefined;
  const nodeEdges = selectedNode
    ? projection.edges.filter(
        (e) => e.from === selectedNode.id || e.to === selectedNode.id,
      )
    : [];
  const nodeFacts = selectedNode
    ? atlas.claims.filter(
        (c) =>
          c.kind === "fact" &&
          c.subjects.some((n) => canonical(n) === selectedNode.id) &&
          filters.sources.includes(c.source_id),
      )
    : [];
  function set<K extends keyof Filters>(k: K, v: Filters[K]) {
    setFilters((f) => ({ ...f, [k]: v }));
  }
  function focus(id: string) {
    set("focus", id);
    setSelection({ kind: "node", id });
    setShowSidebar(false);
  }
  function selectEdge(e: TransferEdge) {
    setSelection({ kind: "edge", id: e.id });
  }
  function chooseNode(id: string) {
    if (!projection.nodes.some((n) => n.id === id)) set("focus", id);
    setSelection({ kind: "node", id });
  }
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-symbol">
            <Network size={22} />
          </span>
          <div>
            <h1>资金路线图谱</h1>
            <span>FUND ROUTE ATLAS</span>
          </div>
        </div>
        <div className="header-center">
          <span className="live-dot" />
          多来源融合 · 研究资料库
        </div>
        <div className="header-actions">
          <button
            className="subtle-button mobile-filter"
            onClick={() => setShowSidebar((v) => !v)}
          >
            <SlidersHorizontal size={17} />
            筛选
          </button>
          <button
            className="subtle-button"
            onClick={() => setShowSources((v) => !v)}
          >
            <BookOpen size={17} />
            来源档案
          </button>
          <span className="dataset-date">数据转录 2026.12.01</span>
        </div>
      </header>
      <div className="workspace">
        <aside className={`sidebar ${showSidebar ? "open" : ""}`}>
          <div className="sidebar-heading">
            <h2>探索图谱</h2>
            <button
              className="icon-button mobile-filter"
              aria-label="收起筛选"
              onClick={() => setShowSidebar(false)}
            >
              <PanelLeftClose size={18} />
            </button>
          </div>
          <label className="search-field">
            <Search size={17} />
            <input
              placeholder="搜索账户或机构"
              aria-label="搜索账户"
              value={filters.search}
              onChange={(e) => set("search", e.target.value)}
            />
            {filters.search && (
              <button aria-label="清空搜索" onClick={() => set("search", "")}>
                <X size={14} />
              </button>
            )}
          </label>
          <div className="sidebar-section">
            <div className="section-title">
              来源融合
              <span>
                {filters.sources.length} / {atlas.sources.length}
              </span>
            </div>
            <div className="source-checks">
              {atlas.sources.map((s) => (
                <label className="source-check" key={s.id}>
                  <input
                    type="checkbox"
                    checked={filters.sources.includes(s.id)}
                    onChange={(e) =>
                      set(
                        "sources",
                        e.target.checked
                          ? [...filters.sources, s.id]
                          : filters.sources.filter((id) => id !== s.id),
                      )
                    }
                  />
                  <SourceBadge id={s.id} />
                  <span>{SOURCE_META[s.id].name}</span>
                </label>
              ))}
            </div>
            <p className="helper">来源编号显示在转账边上，点击可追溯。</p>
          </div>
          <div className="sidebar-section">
            <label className="field-label" htmlFor="asset">
              币种
            </label>
            <select
              id="asset"
              value={filters.asset}
              onChange={(e) => set("asset", e.target.value)}
            >
              <option value="">全部币种（含未注明）</option>
              {assets.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
            {filters.asset && (
              <p className="helper">仅保留明确标注 {filters.asset} 的记录。</p>
            )}
            <label className="member-toggle">
              <input
                type="checkbox"
                checked={filters.memberships}
                onChange={(e) => set("memberships", e.target.checked)}
              />
              显示集合成员关系
            </label>
          </div>
          <div className="sidebar-section accounts-section">
            <div className="section-title">
              账户与节点<span>{matches.length}</span>
            </div>
            <div className="account-list">
              {matches.map((n) => (
                <button
                  key={n.id}
                  className={`account-button ${selection?.id === n.id ? "active" : ""}`}
                  onClick={() => chooseNode(n.id)}
                >
                  <span className={`kind-dot kind-${n.kind}`} />
                  <span>
                    {label(n)}
                    <small>{kindLabels[n.kind] || n.kind}</small>
                  </span>
                  <ChevronRight size={14} />
                </button>
              ))}
              {!matches.length && <p className="helper">没有匹配的账户</p>}
            </div>
          </div>
          <button
            className="reset-button"
            onClick={() => {
              setFilters({ ...defaultFilters, focus: null });
              setSelection(null);
            }}
          >
            恢复全部数据
          </button>
        </aside>
        <main className="main-panel">
          <div className="main-heading">
            <div>
              <div className="eyebrow">统一账户 · 逐边溯源</div>
              <h2>
                {filters.focus ? `${name(filters.focus)}周边` : "融合关系图"}
              </h2>
            </div>
            <div className="view-toggle">
              <button
                aria-pressed={view === "map"}
                onClick={() => setView("map")}
              >
                <Layers3 size={17} />
                图谱
              </button>
              <button
                aria-pressed={view === "list"}
                onClick={() => setView("list")}
              >
                <List size={17} />
                线路表
              </button>
            </div>
          </div>
          <div className="graph-toolbar">
            <div className="counts">
              <span>
                <b>{projection.nodes.length}</b> 节点
              </span>
              <span>
                <b>{projection.edges.length}</b> 方向连接
              </span>
              <span>
                <b>{projection.claimCount}</b> 原始记录
              </span>
            </div>
            <div className="scope-actions">
              {filters.focus ? (
                <button onClick={() => set("focus", null)}>
                  <MaximizeIcon />
                  返回全景
                </button>
              ) : (
                selectedNode && (
                  <button onClick={() => focus(selectedNode.id)}>
                    <Focus size={15} />
                    只看此账户周边
                  </button>
                )
              )}
            </div>
          </div>
          {showSources && (
            <section className="sources-panel">
              <div className="sources-title">
                <h3>原图档案</h3>
                <button
                  className="icon-button"
                  onClick={() => setShowSources(false)}
                  aria-label="关闭来源档案"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="sources-grid">
                {atlas.sources.map((s) => (
                  <button
                    key={s.id}
                    className="source-tile"
                    onClick={() => setImage(s.id)}
                  >
                    <SourceBadge id={s.id} />
                    <div>
                      <strong>{SOURCE_META[s.id].name}</strong>
                      <small>{s.published_date || "日期未注明"}</small>
                    </div>
                    <FileImage size={18} />
                  </button>
                ))}
              </div>
            </section>
          )}
          <div hidden={view !== "map"} className="map-view">
            <Graph
              projection={projection}
              selection={selection}
              onSelect={setSelection}
              query={filters.search}
            />
          </div>
          {view === "list" && (
            <div className="transfer-table-wrap">
              <table className="transfer-table">
                <thead>
                  <tr>
                    <th>方向连接</th>
                    <th>币种</th>
                    <th>来源</th>
                    <th>记录</th>
                  </tr>
                </thead>
                <tbody>
                  {projection.edges.map((e) => (
                    <tr
                      key={e.id}
                      className={selection?.id === e.id ? "selected-row" : ""}
                    >
                      <td>
                        <button onClick={() => selectEdge(e)}>
                          {name(e.from)}
                          <span className="route-separator">→</span>
                          {name(e.to)}
                          {e.status === "asserted_unavailable" && (
                            <small className="blocked-label">
                              原图标为不通
                            </small>
                          )}
                        </button>
                      </td>
                      <td>{e.assets.join(" / ") || "未注明"}</td>
                      <td>
                        <div className="badge-row">
                          {e.sourceIds.map((s) => (
                            <SourceBadge key={s} id={s} />
                          ))}
                        </div>
                      </td>
                      <td>{e.claims.length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!projection.edges.length && (
                <div className="empty-state">没有符合筛选条件的线路</div>
              )}
            </div>
          )}
          <div className="main-footer">
            <span>
              <Check size={14} />
              六张原图已录入 · 原始记录逐条保留
            </span>
            <span>连线表示原图说法，不表示当前已验证可用</span>
          </div>
        </main>
        <aside className="detail-panel">
          <div className="detail-topline">
            <span>关系详情</span>
            <span className="unverified-label">历史资料 · 未核验</span>
          </div>
          {selectedEdge ? (
            <>
              <div className="detail-heading">
                <span className="detail-kind">
                  <ArrowLeftRight size={15} />
                  方向连接
                </span>
                <h2>
                  {name(selectedEdge.from)}
                  <span className="detail-arrow">↓</span>
                  {name(selectedEdge.to)}
                </h2>
                <div className="badge-row">
                  {selectedEdge.sourceIds.map((s) => (
                    <SourceBadge key={s} id={s} />
                  ))}
                  <span className="helper">
                    {selectedEdge.claims.length} 条记录 ·{" "}
                    {selectedEdge.sourceIds.length} 个来源版本
                  </span>
                </div>
                {selectedEdge.status === "asserted_unavailable" && (
                  <p className="blocked-label">原图将此方向标为不通</p>
                )}
              </div>
              <div className="details-note">
                来源记录分别列出。币种、费用和适用条件未合并为统一结论。
              </div>
              <div className="claim-list">
                {selectedEdge.claims.map((c) => (
                  <ClaimCard key={c.id} claim={c} onImage={setImage} />
                ))}
              </div>
            </>
          ) : selectedNode ? (
            <>
              <div className="detail-heading">
                <span className="detail-kind">
                  {kindLabels[selectedNode.kind]}
                  {selectedNode.jurisdiction &&
                    ` · ${selectedNode.jurisdiction}`}
                </span>
                <h2>{label(selectedNode)}</h2>
                <p className="helper">{selectedNode.label}</p>
                {logoNote(selectedNode) && <p className="details-note">{logoNote(selectedNode)}</p>}
                <button
                  className="primary-button focus-button"
                  onClick={() => focus(selectedNode.id)}
                >
                  <Focus size={16} />
                  聚焦此账户
                </button>
              </div>
              {selectedNode.kind === "group" && (
                <p className="details-note">
                  原图中的集合节点。虚线仅说明成员关系，不能据此推断每家机构都可互转。
                </p>
              )}
              <div className="node-routes">
                <h3>
                  相关方向 <span>{nodeEdges.length}</span>
                </h3>
                {nodeEdges.map((e) => (
                  <button
                    className="route-choice"
                    key={e.id}
                    onClick={() => selectEdge(e)}
                  >
                    <span>
                      {e.from === selectedNode.id ? "转往" : "来自"}{" "}
                      <strong>
                        {name(e.from === selectedNode.id ? e.to : e.from)}
                      </strong>
                    </span>
                    <span className="badge-row">
                      {e.sourceIds.map((s) => (
                        <SourceBadge key={s} id={s} />
                      ))}
                      <ChevronRight size={15} />
                    </span>
                  </button>
                ))}
                {!nodeEdges.length && (
                  <p className="helper">当前筛选下没有明确转账边。</p>
                )}
              </div>
              {!!nodeFacts.length && (
                <div className="node-facts">
                  <h3>
                    账户与产品附注 <span>{nodeFacts.length}</span>
                  </h3>
                  {nodeFacts.map((f) => (
                    <ClaimCard key={f.id} claim={f} onImage={setImage} />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="empty-detail">
              <Network size={36} />
              <h2>从一个账户开始</h2>
              <p>点选节点查看相关方向，或点选箭头比较不同来源的原始记录。</p>
              <button
                className="primary-button"
                onClick={() =>
                  setSelection({
                    kind: "node",
                    id: projection.nodes.some((n) => n.id === "ibkr")
                      ? "ibkr"
                      : projection.nodes[0]?.id || "",
                  })
                }
                disabled={!projection.nodes.length}
              >
                查看账户
              </button>
            </div>
          )}
        </aside>
      </div>
      {image && <ImageDialog sourceId={image} onClose={() => setImage(null)} />}
    </div>
  );
}
function MaximizeIcon() {
  return <Layers3 size={15} />;
}
