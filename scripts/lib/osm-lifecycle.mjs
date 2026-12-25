const INACTIVE = ['disused', 'abandoned', 'demolished', 'razed', 'construction'];
const KINDS = { building: 'buildings', highway: 'roads', railway: 'rails' };

export function inactiveOsmKinds(tags) {
  const kinds = new Set();
  for (const [key, kind] of Object.entries(KINDS)) {
    if (INACTIVE.includes(tags[key])
      || INACTIVE.some((status) => {
        const prefixed = tags[`${status}:${key}`];
        return (Boolean(prefixed) && prefixed !== 'no')
          || (tags[key] && /^(yes|true|1)$/.test(tags[status] || ''));
      })) {
      kinds.add(kind);
    }
  }
  if (tags.building && INACTIVE.some((status) => /^(station|halt)$/.test(tags[`${status}:railway`] || ''))) {
    kinds.add('buildings');
  }
  return kinds;
}
