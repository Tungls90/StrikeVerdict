import { brokers } from '../../data/brokers';
/** The click app reads this list on every refresh, so a new broker shows up there as soon as the site is published. */
export const GET = () => new Response(JSON.stringify(brokers.map((b) => ({ slug: b.slug, name: b.name, paid: b.isAffiliate }))), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
