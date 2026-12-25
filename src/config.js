/**
 * PurwokertoSim v0.1 central configuration.
 * Default visual mode MUST remain 'ilustrasi' for ASUS Vivobook Go 14
 * (8 GB RAM, integrated graphics).
 */

export const APP_VERSION = '0.1.0';
export const DEFAULT_VISUAL_MODE = 'ilustrasi';

// Vertical exaggeration for macro diorama readability so Baturraden & Gunung Slamet
// clearly read as a continuous rise to the north while Purwokerto stays walkable/flat.
export const ELEVATION_SCALE = 1.0;

export const DISTRICT_STYLE = Object.freeze({
  'purwokerto-utara': {
    label: 'Purwokerto Utara',
    short: 'Pwt. Utara',
    border: '#d96b43',
    tint: '#e9c4a6',
    buildingBase: '#f3ede2',
    roofTint: '#c97859',
  },
  'purwokerto-barat': {
    label: 'Purwokerto Barat',
    short: 'Pwt. Barat',
    border: '#4f7cac',
    tint: '#bfd4e5',
    buildingBase: '#eef1f4',
    roofTint: '#7a94ad',
  },
  'purwokerto-selatan': {
    label: 'Purwokerto Selatan',
    short: 'Pwt. Selatan',
    border: '#c28f2c',
    tint: '#e8d8ad',
    buildingBase: '#f4efe3',
    roofTint: '#c29258',
  },
  'purwokerto-timur': {
    label: 'Purwokerto Timur',
    short: 'Pwt. Timur',
    border: '#b84a62',
    tint: '#e6c2cb',
    buildingBase: '#f7f1ec',
    roofTint: '#bc6d61',
  },
  dukuhwaluh: {
    label: 'Dukuhwaluh',
    short: 'Dukuhwaluh (UMP)',
    border: '#4c956c',
    tint: '#bfd9c3',
    buildingBase: '#f2f0e6',
    roofTint: '#c07a52',
  },
  baturraden: {
    label: 'Baturraden',
    short: 'Baturraden',
    border: '#2d6a4f',
    tint: '#9dc4a3',
    buildingBase: '#efeae0',
    roofTint: '#9b6a4a',
  },
});

export const PALETTE = Object.freeze({
  ilustrasi: {
    skyBg: '#dce9f2',
    fogColor: '#dce9f2',
    plinthSide: '#c9bea9',
    plinthBottom: '#8f8473',
    roadTrunk: '#545b63',
    roadPrimary: '#636c75',
    roadSecondary: '#7a838c',
    roadTertiary: '#98a0a8',
    roadResidential: '#bcc2c7',
    roadService: '#cfd4d8',
    rail: '#4a3d36',
    water: '#68a8d6',
    forest: '#3d7c54',
    green: '#7cb56b',
    park: '#88c46f',
    agricultural: '#b7cf79',
    campus: '#d8ceb7',
    commercial: '#e3cfc2',
    industrial: '#c9cdd1',
    residential: '#d9d8cc',
    bldgCommercial: '#f0e2d6',
    bldgCivic: '#e6d8be',
    bldgDormitory: '#e4eadc',
    bldgIndustrial: '#d3d9de',
    bldgResidential: '#f4f0e6',
    treeCanopyDark: '#2f6d46',
    treeCanopyLight: '#589c5e',
    treePine: '#275a42',
    treeTrunk: '#6d503c',
  },
  realism: {
    skyBg: '#c5d8ea',
    fogColor: '#cad8e4',
    plinthSide: '#6d675c',
    plinthBottom: '#423e38',
    roadTrunk: '#3a3d42',
    roadPrimary: '#464a50',
    roadSecondary: '#5a5f66',
    roadTertiary: '#737880',
    roadResidential: '#94989d',
    roadService: '#a8acb0',
    rail: '#3d332c',
    water: '#3d7ba6',
    forest: '#2d5939',
    green: '#5d8a4b',
    park: '#679953',
    agricultural: '#8ea352',
    campus: '#b8ae96',
    commercial: '#c2b0a2',
    industrial: '#9ea3a8',
    residential: '#bab5a6',
    bldgCommercial: '#d9ccc0',
    bldgCivic: '#cfbfa4',
    bldgDormitory: '#cbd4c4',
    bldgIndustrial: '#b2b8be',
    bldgResidential: '#ded8cc',
    treeCanopyDark: '#234f33',
    treeCanopyLight: '#3f7341',
    treePine: '#1d402f',
    treeTrunk: '#543c2c',
  },
});

export const HARDWARE_PROFILE = Object.freeze({
  targetDevice: 'ASUS Vivobook Go 14 (8 GB RAM, integrated graphics)',
  maxPixelRatio: 1.5,
  maxBuildingsPerDistrictIlustrasi: 10000,
  maxTreesPerDistrict: 900,
  progressiveDelayMs: 90,
});
