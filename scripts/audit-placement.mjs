import fs from 'node:fs';
import { ACTIVE_DISTRICT_SLUGS } from '../src/config.js';
import { mosqueApronRing, roadSurfaceWidth } from '../src/core/road-profile.js';
import { roadsAroundMakam } from '../src/core/makam-ragasemangsang.js';
import { UNDERPASS_LANE_WIDTH, UNDERPASS_ROAD_IDS } from '../src/core/underpass-jenderal-soedirman.js';
import { auditPlacements } from './lib/placement-overlap.mjs';

const read = (file) => JSON.parse(fs.readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));
const districts = ACTIVE_DISTRICT_SLUGS.map((id) => read(`public/data/districts/${id}.json`));
const world = read('public/data/world-index.json');
const { shapes } = read('public/data/bespoke-shapes.json');
const tags = new Map();
for (const slug of ACTIVE_DISTRICT_SLUGS) {
  for (const el of read(`data/raw/osm/${slug}.raw.json`).elements) {
    if (el.type === 'way') tags.set(`w${el.id}`, el.tags || {});
  }
}

// The compiled rings are projected in metres. Compare the width visible in the
// district meshes (including sidewalks), not a line or an arbitrary buffer.
function legacyRoadWidth(road) {
  const { id, c, w } = road;
  if (id === 'w779485041') return 9;
  if (['trunk', 'primary', 'secondary', 'tertiary'].includes(c)) {
    const min = { trunk: 13.5, primary: 11, secondary: 8.4, tertiary: 6.6 }[c];
    return Math.max(w || min, min) + 3.2;
  }
  if (c === 'residential') return Math.max(w || 4.5, 4.6);
  return c === 'path' ? Math.max(w || 2, 2.2) : 3.5;
}

const baseline = process.argv.includes('--baseline');
const distinct = (items) => [...new Map(items.map((value) => [value.id, value])).values()];
const hasTag = (tag) => Boolean(tag && tag !== 'no');
const gradeTags = (way) => ({
  bridge: hasTag(way.bridge || tags.get(way.id)?.bridge),
  underground: Boolean(way.underground) || hasTag(tags.get(way.id)?.tunnel),
});
const bridgeWidths = new Map(world.spine.bridges.map((bridge) => [bridge.id, bridge.deckWidth]));
const roads = distinct([...world.spine.roads.filter((way) => ACTIVE_DISTRICT_SLUGS.includes(way.district)), ...districts.flatMap((d) => d.roads)]);
const rails = distinct(districts.flatMap((d) => d.rails));
const channels = distinct(districts.flatMap((d) => d.waterways));
const corridors = [
  ...roads.flatMap((way) => baseline ? [way] : roadsAroundMakam(way)).map((way) => ({
    ...way, ...gradeTags(way), kind: 'road',
    width: bridgeWidths.get(way.id) || (UNDERPASS_ROAD_IDS.has(way.id) ? UNDERPASS_LANE_WIDTH : baseline
      ? legacyRoadWidth(way.id === 'w188861358' ? { ...way, w: 11.5 } : way)
      : roadSurfaceWidth({ ...way, ...gradeTags(way) })),
  })),
  ...rails.map((way) => ({ ...way, ...gradeTags(way), kind: 'rail', width: 5.6 })),
  ...channels.map((way) => ({ ...way, kind: 'water', width: way.w })),
  ...world.spine.riverAreas.map((area) => ({ ...area, kind: 'water' })),
];

const bespokeDistrict = {
  w190870205: 'purwokerto-selatan', w193845415: 'purwokerto-selatan', w196614979: 'purwokerto-selatan',
  w190400100: 'purwokerto-barat', w867542859: 'purwokerto-barat',
  w874773228: 'purwokerto-barat', w1573340770: 'purwokerto-barat',
  w194870438: 'purwokerto-timur', w211424676: 'dukuhwaluh', w863181568: 'dukuhwaluh',
  w190030574: 'purwokerto-utara',
};
const details = process.argv.includes('--details');
const round = (meters) => +meters.toFixed(3);
const report = [];
for (const [i, district] of districts.entries()) {
  const slug = ACTIVE_DISTRICT_SLUGS[i];
  const buildings = district.buildings.concat(Object.values(shapes).filter((site) => bespokeDistrict[site.id] === slug));
  const rows = auditPlacements(buildings.map((building) => ({
    ...building,
    r: !baseline && building.id === 'w193845415' ? mosqueApronRing(building.r) : building.r,
    overhead: hasTag(tags.get(building.id)?.bridge) || building.id === 'w874773228' || building.id === 'w1573340772'
      || (tags.get(building.id)?.building === 'roof' && Number(tags.get(building.id)?.layer) > 0),
    railDepot: tags.get(building.id)?.railway === 'depot',
  })), corridors);
  const sums = (key) => Object.fromEntries(['road', 'water', 'rail'].map((kind) => [
    kind, round(rows.reduce((sum, row) => sum + row[key][kind], 0)),
  ]));
  const overlap = rows.filter((row) => row.hits.length).sort((a, b) =>
    Object.values(b.atGrade).reduce((sum, value) => sum + value, 0) -
    Object.values(a.atGrade).reduce((sum, value) => sum + value, 0));
  report.push({
    slug, compiledBuildings: district.buildings.length, auditedFootprints: buildings.length,
    atGrade: sums('atGrade'), separated: sums('separated'), operational: sums('operational'), footprintsWithOverlap: overlap.length,
    ...(slug === 'purwokerto-selatan' && { mosque: rows.find(({ id }) => id === 'w193845415') }),
    ...(details ? { footprints: rows } : { largest: overlap.slice(0, 5) }),
  });
}
console.log(JSON.stringify(report, null, 2));
