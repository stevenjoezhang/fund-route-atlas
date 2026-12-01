import { useEffect, useRef, useState } from "react";
import cytoscape from "cytoscape";
import type { Core, StylesheetJson } from "cytoscape";
import { Plus, Minus, Maximize, RotateCcw, ImageDown } from "lucide-react";
import { label, SOURCE_META } from "./model";
import { logoFor } from "./logos";
import type { Projection, Selection } from "./types";
const elkPromise = import("elkjs/lib/elk.bundled.js").then(
  (module) => new module.default(),
);
const palette: Record<string, string> = {
  bank_account: "#e6f2ef",
  brokerage_account: "#e9edfc",
  payment_account: "#e5f2f6",
  exchange_account: "#fff0de",
  wallet: "#fff0de",
  card_product: "#f7ebf2",
  group: "#f1f3f5",
  asset_market: "#e9edfc",
  cash_access: "#f7ebf2",
  destination: "#f7ebf2",
};
const styles: StylesheetJson = [
  {
    selector: "node",
    style: {
      label: "data(label)",
      width: 140,
      height: 54,
      "background-color": "data(color)",
      "border-width": 1,
      "border-color": "#bfcfd2",
      shape: "roundrectangle",
      "text-valign": "center",
      "text-halign": "center",
      color: "#263e48",
      "font-size": 14,
      "font-family": "system-ui, sans-serif",
      "text-wrap": "wrap",
      "text-max-width": "128px",
      "overlay-opacity": 0,
    },
  },
  {
    selector: "node[hasLogo]",
    style: {
      "background-image": "data(logo)",
      "background-fit": "none",
      "background-width": "30px",
      "background-height": "30px",
      "background-position-x": "8%",
      "background-position-y": "50%",
      "background-repeat": "no-repeat",
      "text-margin-x": 17,
      "text-max-width": "90px",
      "font-size": 12,
    },
  },
  {
    selector: 'node[logoWide]',
    style: { "background-width": "100px", "background-height": "14px", "background-position-x": "50%", "background-position-y": "20%", "text-margin-x": 0, "text-margin-y": 10 },
  },
  {
    selector: 'node[kind = "group"]',
    style: {
      shape: "round-hexagon",
      "border-style": "dashed",
      "background-color": "#f1f3f5",
      "font-size": 13,
    },
  },
  {
    selector: "edge",
    style: {
      width: 1.4,
      "curve-style": "bezier",
      "line-color": "#93a7b0",
      "target-arrow-color": "#93a7b0",
      "target-arrow-shape": "triangle",
      "arrow-scale": 0.9,
      label: "data(label)",
      "font-size": 11,
      color: "#526976",
      "text-background-color": "#f8fafb",
      "text-background-opacity": 0.94,
      "text-background-padding": "3px",
      "text-rotation": "autorotate",
      "min-zoomed-font-size": 9,
      "overlay-opacity": 0,
    },
  },
  {
    selector: 'edge[kind = "membership"]',
    style: {
      "line-style": "dotted",
      "line-color": "#bec8cd",
      "target-arrow-shape": "none",
      label: "集合成员",
      "font-size": 10,
      width: 1,
    },
  },
  {
    selector: 'edge[status = "asserted_unavailable"]',
    style: {
      "line-color": "#be6559",
      "target-arrow-color": "#be6559",
      "line-style": "dashed",
    },
  },
  { selector: ".dim", style: { opacity: 0.17 } },
  {
    selector: "node.chosen",
    style: {
      "border-color": "#0c7d79",
      "border-width": 3,
      "background-color": "#d3eee7",
    },
  },
  {
    selector: "edge.chosen",
    style: {
      width: 3,
      "line-color": "#0c7d79",
      "target-arrow-color": "#0c7d79",
      "z-index": 10,
      "font-size": 13,
      color: "#075c59",
    },
  },
  {
    selector: "node.match",
    style: { "border-color": "#c17b32", "border-width": 3 },
  },
];
export default function Graph({
  projection,
  selection,
  onSelect,
  query,
}: {
  projection: Projection;
  selection: Selection;
  onSelect: (s: Selection) => void;
  query: string;
}) {
  const container = useRef<HTMLDivElement>(null),
    cy = useRef<Core | null>(null),
    callback = useRef(onSelect),
    revision = useRef(0);
  callback.current = onSelect;
  const [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [layoutVersion, setLayoutVersion] = useState(0);
  useEffect(() => {
    if (!container.current) return;
    const instance = cytoscape({
      container: container.current,
      style: styles,
      wheelSensitivity: 0.22,
      minZoom: 0.12,
      maxZoom: 2.8,
      boxSelectionEnabled: false,
    });
    cy.current = instance;
    instance.on("tap", "node", (e) =>
      callback.current({ kind: "node", id: e.target.id() }),
    );
    instance.on("tap", "edge", (e) => {
      if (e.target.data("kind") !== "membership")
        callback.current({ kind: "edge", id: e.target.id() });
    });
    instance.on("tap", (e) => {
      if (e.target === instance) callback.current(null);
    });
    const observer = new ResizeObserver(() => {
      instance.resize();
      if (container.current?.clientWidth && container.current.clientHeight && instance.nodes().length) {
        instance.fit(undefined, container.current.clientWidth < 600 ? 24 : 38);
      }
    });
    observer.observe(container.current);
    return () => {
      revision.current++;
      observer.disconnect();
      instance.destroy();
      cy.current = null;
    };
  }, []);
  useEffect(() => {
    const instance = cy.current;
    if (!instance) return;
    const current = ++revision.current;
    setBusy(true);
    setError("");
    const allEdges = [
      ...projection.edges.map((e) => ({
        id: e.id,
        sources: [e.from],
        targets: [e.to],
      })),
      ...projection.memberships.map((e) => ({
        id: e.id,
        sources: [e.from],
        targets: [e.to],
      })),
    ];
    elkPromise
      .then((elk) =>
        elk.layout({
          id: "root",
          layoutOptions: {
            "elk.algorithm": "layered",
            "elk.direction": "RIGHT",
            "elk.spacing.nodeNode": "38",
            "elk.layered.spacing.nodeNodeBetweenLayers": "95",
            "elk.layered.considerModelOrder.strategy": "NODES_AND_EDGES",
            "elk.layered.nodePlacement.strategy": "NETWORK_SIMPLEX",
          },
          children: projection.nodes.map((n) => ({
            id: n.id,
            width: 140,
            height: 54,
          })),
          edges: allEdges,
        }),
      )
      .then((result) => {
        if (current !== revision.current || instance.destroyed()) return;
        const positions = new Map(
          result.children?.map((n) => [
            n.id,
            { x: (n.x || 0) + 70, y: (n.y || 0) + 27 },
          ]),
        );
        instance.batch(() => {
          instance.elements().remove();
          instance.add([
            ...projection.nodes.map((n) => ({
              data: {
                id: n.id,
                label: label(n),
                kind: n.kind,
                color: palette[n.kind] || "#f1f3f5",
                ...(logoFor(n) ? { logo: logoFor(n), hasLogo: true } : {}),
                ...(["p-ant-hk", "p-welab"].includes(n.provider_id || "") ? { logoWide: true } : {}),
              },
              position: positions.get(n.id),
            })),
            ...projection.edges.map((e) => ({
              data: {
                id: e.id,
                source: e.from,
                target: e.to,
                kind: "transfer",
                status: e.status,
                label: e.sourceIds.map((s) => SOURCE_META[s].code).join(" · "),
              },
            })),
            ...projection.memberships.map((e) => ({
              data: {
                id: e.id,
                source: e.from,
                target: e.to,
                kind: "membership",
              },
            })),
          ]);
        });
        instance.layout({ name: "preset", fit: true, padding: 38 }).run();
        setBusy(false);
      })
      .catch((e) => {
        if (current === revision.current) {
          setError(String(e));
          setBusy(false);
        }
      });
  }, [projection, layoutVersion]);
  useEffect(() => {
    const instance = cy.current;
    if (!instance || busy) return;
    instance.elements().removeClass("dim chosen match");
    if (selection) {
      const selected = instance.getElementById(selection.id);
      if (selected.nonempty()) {
        const near =
          selection.kind === "node"
            ? selected.closedNeighborhood()
            : selected.union(selected.connectedNodes());
        instance.elements().not(near).addClass("dim");
        selected.addClass("chosen");
      }
    }
    if (query.trim())
      instance
        .nodes()
        .filter((n) =>
          String(n.data("label")).toLowerCase().includes(query.toLowerCase()),
        )
        .addClass("match");
  }, [selection, busy, query]);
  function zoom(factor: number) {
    const c = cy.current;
    if (c)
      c.zoom({
        level: c.zoom() * factor,
        renderedPosition: { x: c.width() / 2, y: c.height() / 2 },
      });
  }
  function exportImage() {
    const c = cy.current;
    if (!c) return;
    const a = document.createElement("a");
    a.href = c.png({
      full: true,
      bg: "#f8fafb",
      scale: 2,
      maxWidth: 5000,
      maxHeight: 5000,
    });
    a.download = "fund-route-atlas.png";
    a.click();
  }
  return (
    <div className="graph-shell">
      <div
        className="graph-canvas"
        ref={container}
        role="img"
        aria-label="融合所有已选来源的资金转账关系图；可通过账户列表和线路表使用键盘查看同样的数据"
      />
      {busy && (
        <div className="graph-status" role="status">
          正在排列账户与线路…
        </div>
      )}
      {error && (
        <div className="graph-status error" role="alert">
          布局失败：{error}
          <button onClick={() => setLayoutVersion((v) => v + 1)}>重试</button>
        </div>
      )}
      {!busy && !projection.nodes.length && (
        <div className="graph-status">没有符合筛选条件的记录</div>
      )}
      <div className="graph-legend">
        <span>
          <i className="legend-node bank" />
          银行
        </span>
        <span>
          <i className="legend-node broker" />
          证券
        </span>
        <span>
          <i className="legend-node crypto" />
          交易所 / 钱包
        </span>
        <span>⬡ 集合</span>
      </div>
      <div className="canvas-actions">
        <button aria-label="放大" title="放大" onClick={() => zoom(1.3)}>
          <Plus size={18} />
        </button>
        <button aria-label="缩小" title="缩小" onClick={() => zoom(1 / 1.3)}>
          <Minus size={18} />
        </button>
        <button
          aria-label="适合画布"
          title="适合画布"
          onClick={() => cy.current?.fit(undefined, 38)}
        >
          <Maximize size={18} />
        </button>
        <button
          aria-label="重新排列"
          title="重新排列"
          onClick={() => setLayoutVersion((v) => v + 1)}
        >
          <RotateCcw size={18} />
        </button>
        <button aria-label="导出图片" title="导出图片" onClick={exportImage}>
          <ImageDown size={18} />
        </button>
      </div>
      <div className="canvas-hint">拖动平移 · 滚轮缩放 · 点选账户或箭头</div>
    </div>
  );
}
