/**
 * PurwokertoSim v0.1 central configuration.
 * Default visual mode MUST remain 'ilustrasi' for ASUS Vivobook Go 14
 * (8 GB RAM, integrated graphics).
 */

export const APP_VERSION = '0.1.0';
export const DEFAULT_VISUAL_MODE = 'ilustrasi';

// Active v0.1 regions (5 districts). Baturraden is temporarily disabled from
// runtime loading, rendering, and HUD while preserving its raw & compiled data
// for a future version update. Gunung Slamet remains the northern DEM backdrop.
export const ACTIVE_DISTRICT_SLUGS = Object.freeze([
  'purwokerto-timur',
  'purwokerto-barat',
  'purwokerto-utara',
  'purwokerto-selatan',
  'dukuhwaluh',
]);

export const DISABLED_DISTRICT_SLUGS = Object.freeze([
  'baturraden',
]);

export function isDistrictActive(slug) {
  return ACTIVE_DISTRICT_SLUGS.includes(slug);
}

// True 1:1 metric elevation scale from Copernicus DEM so Baturraden rises
// continuously north up to Gunung Slamet while Purwokerto stays walkable.
export const ELEVATION_SCALE = 1.0;

export const DISTRICT_STYLE = Object.freeze({
  'purwokerto-utara': {
    label: 'Purwokerto Utara',
    short: 'Pwt. Utara',
    border: '#d96b43',
    tint: '#e9c4a6',
    buildingBase: '#dcd4c4',
    roofTint: '#b55436',
  },
  'purwokerto-barat': {
    label: 'Purwokerto Barat',
    short: 'Pwt. Barat',
    border: '#4f7cac',
    tint: '#bfd4e5',
    buildingBase: '#d6d4cc',
    roofTint: '#98452c',
  },
  'purwokerto-selatan': {
    label: 'Purwokerto Selatan',
    short: 'Pwt. Selatan',
    border: '#c28f2c',
    tint: '#e8d8ad',
    buildingBase: '#dbd3c2',
    roofTint: '#a64d32',
  },
  'purwokerto-timur': {
    label: 'Purwokerto Timur',
    short: 'Pwt. Timur',
    border: '#b84a62',
    tint: '#e6c2cb',
    buildingBase: '#ded7cb',
    roofTint: '#b55436',
  },
  dukuhwaluh: {
    label: 'Dukuhwaluh',
    short: 'Dukuhwaluh (UMP)',
    border: '#4c956c',
    tint: '#bfd9c3',
    buildingBase: '#d9d4c7',
    roofTint: '#98452c',
  },
  baturraden: {
    label: 'Baturraden',
    short: 'Baturraden',
    border: '#2d6a4f',
    tint: '#9dc4a3',
    buildingBase: '#d6d0c4',
    roofTint: '#7c3c29',
  },
});

export const PALETTE = Object.freeze({
  ilustrasi: {
    skyBg: '#cfe0ee',
    fogColor: '#d4e2ee',
    plinthSide: '#9a9182',
    plinthBottom: '#5e584e',
    roadTrunk: '#34393f',
    roadPrimary: '#3c4248',
    roadSecondary: '#474d54',
    roadTertiary: '#545a61',
    roadResidential: '#60666d',
    roadService: '#52575e',
    sidewalk: '#a8a499',
    rail: '#473f39',
    railBallast: '#645d55',
    water: '#224749',
    embankment: '#525753',
    forest: '#204a2a',
    green: '#37692e',
    park: '#3a6c30',
    agricultural: '#567836',
    campus: '#6c7075',
    commercial: '#6c7075',
    industrial: '#63686e',
    residential: '#656b63',
    bldgCommercial: '#c4ced6',
    bldgCivic: '#dcd4c4',
    bldgDormitory: '#cfd6cc',
    bldgIndustrial: '#b5bec4',
    bldgResidential: '#dcd4c4',
    treeCanopyDark: '#1e461d',
    treeCanopyLight: '#376b2d',
    treePine: '#1f452d',
    treeTrunk: '#523b2a',
  },
  realism: {
    skyBg: '#bed3e6',
    fogColor: '#c5d5e3',
    plinthSide: '#6d675c',
    plinthBottom: '#423e38',
    roadTrunk: '#2a2e33',
    roadPrimary: '#32373d',
    roadSecondary: '#3d4248',
    roadTertiary: '#494f56',
    roadResidential: '#565c63',
    roadService: '#494e54',
    sidewalk: '#959187',
    rail: '#39322c',
    railBallast: '#544e47',
    water: '#1b3d40',
    embankment: '#454a46',
    forest: '#1a3d22',
    green: '#2e5926',
    park: '#315d28',
    agricultural: '#4a682e',
    campus: '#5e6267',
    commercial: '#5e6267',
    industrial: '#555a60',
    residential: '#595f57',
    bldgCommercial: '#b4c0ca',
    bldgCivic: '#cfc7b7',
    bldgDormitory: '#c0c8bd',
    bldgIndustrial: '#a4adb3',
    bldgResidential: '#cfc7b7',
    treeCanopyDark: '#173816',
    treeCanopyLight: '#2b5723',
    treePine: '#163624',
    treeTrunk: '#443022',
  },
});

export const HARDWARE_PROFILE = Object.freeze({
  targetDevice: 'ASUS Vivobook Go 14 (8 GB RAM, integrated graphics)',
  maxPixelRatio: 1.5,
  chunkSizeM: 1000,
  detailRadiusM: 1500,
  shadowRadiusM: 1450,
  maxBuildingsPerDistrictIlustrasi: Infinity,
  progressiveDelayMs: 40,
});
