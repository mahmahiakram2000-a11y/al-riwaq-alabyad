import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

type Commune = { code: string; name: string };
type Wilaya = { code: string; name: string; communes: Commune[] };

const locations = JSON.parse(
  readFileSync("data/algeria-locations.json", "utf8"),
) as Wilaya[];
const metadata = JSON.parse(
  readFileSync("data/algeria-locations.metadata.json", "utf8"),
) as {
  expectedWilayaCount: number;
  expectedCommuneCount: number;
  provenance: { publicationDate: string; primaryReference: string };
};

test("canonical location catalog matches its documented administrative counts", () => {
  assert.equal(locations.length, metadata.expectedWilayaCount);
  assert.equal(
    locations.reduce((total, wilaya) => total + wilaya.communes.length, 0),
    metadata.expectedCommuneCount,
  );
  assert.equal(locations.length, 69);
  assert.equal(
    locations.reduce((total, wilaya) => total + wilaya.communes.length, 0),
    1541,
  );
  assert.match(metadata.provenance.publicationDate, /^2026-04-05$/);
  assert.match(metadata.provenance.primaryReference, /القانون رقم 26-06/);
});

test("wilaya and commune codes are unique strings with valid parent membership", () => {
  const wilayaCodes = locations.map((wilaya) => wilaya.code);
  const communeCodes = locations.flatMap((wilaya) =>
    wilaya.communes.map((commune) => commune.code),
  );

  assert.equal(new Set(wilayaCodes).size, wilayaCodes.length);
  assert.equal(new Set(communeCodes).size, communeCodes.length);

  for (const wilaya of locations) {
    assert.match(wilaya.code, /^\\d{2}$/);
    for (const commune of wilaya.communes) {
      assert.match(commune.code, /^\\d{4}$/);
      assert.equal(typeof commune.name, "string");
      assert.ok(commune.name.length > 0);
    }
  }
});

test("commune membership is determined by its actual JSON parent, never code prefix", () => {
  const barika = locations.find((wilaya) => wilaya.name === "بريكة");
  assert.ok(barika);
  assert.ok(barika.communes.some((commune) => commune.name === "بريكة"));
  const barikaCommune = barika.communes.find((commune) => commune.name === "بريكة");
  assert.ok(barikaCommune);
  assert.equal(barika.code, "60");
  assert.equal(barikaCommune.code, "0542");
  assert.notEqual(barikaCommune.code.slice(0, 2), barika.code);
});
