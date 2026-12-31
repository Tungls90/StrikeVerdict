import { brokers } from './brokers'; import rules from './restricted.json';

/** Country codes for the regulators named in broker alerts. The build stops if a new alert names a country that is missing here. */
const CODES: Record<string, string> = {
  Australia: 'AU', Brazil: 'BR', Canada: 'CA', Chile: 'CL', Cyprus: 'CY', India: 'IN', Indonesia: 'ID', Italy: 'IT', Malaysia: 'MY', 'New Zealand': 'NZ', Nigeria: 'NG',
  Poland: 'PL', Portugal: 'PT', Singapore: 'SG', 'South Africa': 'ZA', Spain: 'ES', Ukraine: 'UA', 'United Kingdom': 'GB', 'United States': 'US',
};

/** Brokers with an alert, by country: { MY: ['quotex', ...] } */
const flagged: Record<string, string[]> = {};
for (const b of brokers) for (const w of b.warnings) {
  const name = w.authority.split(',')[0], code = CODES[name];
  if (!code) throw new Error(`Add "${name}" to CODES in src/data/countries.ts (alert for ${b.name})`);
  const list = (flagged[code] ??= []); if (!list.includes(b.slug)) list.push(b.slug);
}

export const countryData = { restricted: rules.codes, flagged, names: Object.fromEntries(brokers.map((b) => [b.slug, b.name])) };
