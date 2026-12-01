import { test } from "node:test";
import assert from "node:assert/strict";
import raw from "./data/atlas.json";
import { project } from "./model";
import type { Atlas, Filters } from "./types";
const atlas = raw as Atlas;
const all: Filters = {
  sources: atlas.sources.map((s) => s.id),
  asset: "",
  search: "",
  focus: null,
  memberships: true,
};
test("all 123 directional claims survive fusion exactly once", () => {
  const p = project(atlas, all);
  const ids = p.edges.flatMap((e) => e.claims.map((c) => c.id));
  assert.equal(ids.length, 123);
  assert.equal(new Set(ids).size, 123);
  assert.ok(p.edges.length < 123);
  assert.equal(p.nodes.filter((n) => n.id === "ibkr").length, 1);
});
test("shared accounts aggregate sources without merging opposite directions", () => {
  const p = project(atlas, all);
  const e = p.edges.find((e) => e.from === "ibkr" && e.to === "wise");
  assert.deepEqual(e?.sourceIds, ["m1", "m13"]);
  assert.ok(p.edges.some((e) => e.from === "wise" && e.to === "ibkr"));
  assert.equal(e?.claims.length, 2);
});
test("group membership never manufactures a transfer", () => {
  const p = project(atlas, { ...all, sources: ["ni"] });
  assert.equal(p.claimCount, 8);
  assert.equal(p.edges.length, 7);
  assert.ok(p.memberships.length > 0);
  assert.equal(
    p.edges.some((e) => e.from === "boc-hk" && e.to === "ibkr"),
    false,
  );
});
test("blocked edges remain explicit and are not dropped", () => {
  const p = project(atlas, all);
  assert.equal(
    p.edges.filter((e) => e.status === "asserted_unavailable").length,
    2,
  );
});
test("currency filter applies to claims before fusion; unknown is not all currencies", () => {
  const p = project(atlas, { ...all, asset: "GBP" });
  assert.ok(p.edges.length > 0);
  assert.ok(
    p.edges.every((e) =>
      e.claims.every((c) => c.route?.assets.includes("GBP")),
    ),
  );
  assert.equal(p.memberships.length, 0);
});
test("source and neighborhood filters preserve attribution and endpoints", () => {
  const p = project(atlas, { ...all, sources: ["m13"], focus: "ibkr" });
  assert.ok(
    p.edges.every(
      (e) =>
        e.sourceIds.join() === "m13" && (e.from === "ibkr" || e.to === "ibkr"),
    ),
  );
  assert.ok(
    p.edges.every(
      (e) =>
        p.nodes.some((n) => n.id === e.from) &&
        p.nodes.some((n) => n.id === e.to),
    ),
  );
});
test("duplicate stock drawing aliases retain both original observations", () => {
  const p = project(atlas, { ...all, sources: ["sn"] });
  assert.equal(
    p.nodes.some((n) => n.id === "us-stock-duplicate"),
    false,
  );
  assert.equal(
    p.edges.find((e) => e.from === "sn-broker" && e.to === "us-stock")?.claims
      .length,
    2,
  );
});
