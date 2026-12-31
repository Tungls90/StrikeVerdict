import affiliate from './affiliate.json';
import { details } from './details';
import { extras } from './extras';

export type Source = { label: string; url: string };
export type Warning = { authority: string; date?: string; note: string; source: Source; primary: boolean };
export type Broker = {
  slug: string; name: string; mark: string;
  bestFor: string; summary: string;
  founded: string | null; entity: string;
  regulationShort: string; regulation: string[];
  hasLicence: boolean;
  minDeposit: number; minTrade: number | null;
  /** Highest payout reported for the entry account, in percent */
  payout: number | null; payoutNote: string;
  expiry: string | null; longExpiry: boolean;
  assets: number | null;
  demo: boolean; copy: boolean; mt: boolean; bonus: boolean | null;
  platforms: string;
  /** none | some | heavy */
  fees: 'none' | 'some' | 'heavy'; feesNote: string;
  warnings: Warning[];
  strengths: string[]; drawbacks: string[];
  avoidIf: string;
  sources: Source[];
  /** A sign-up offer carried by our partner link, always shown with its conditions */
  promo?: { percent: number; code: string; minDeposit: number; terms: string };
  /** Only when it differs from site.checked */
  checked?: { date: string; label: string };
};

const DT = (p: string): Source => ({ label: 'DayTrading.com review', url: `https://www.daytrading.com/${p}` });
const WR: Source = { label: 'WR Trading broker comparison', url: 'https://wrtrading.com/trading-brokers/binary-options-brokers/' };
const BOR = (p: string): Source => ({ label: 'BinaryOptions.net review', url: `https://www.binaryoptions.net/${p}` });
const BO: Source = { label: 'BinaryOptions.net broker table', url: 'https://www.binaryoptions.net/' };
const iscan = (id: number): Source => ({ label: `IOSCO I-SCAN alert ${id}`, url: `https://www.iosco.org/i-scan/?id=${id}` });
const red = (id: number): Source => ({ label: 'CFTC RED List entry', url: `https://www.cftc.gov/REDlist/node/${id}` });

const RBI: Source = { label: 'RBI Alert List', url: 'https://www.rbi.org.in/scripts/bs_viewcontent.aspx?Id=4235' };

const raw: Broker[] = [
  {
    slug: 'deriv', name: 'Deriv', mark: 'De',
    bestFor: 'Traders who put licensing first',
    summary: 'The only broker in this group with licences from several government regulators. Most clients outside Europe are still served by an offshore entity, so check which one your account sits with.',
    founded: '1999', entity: 'Deriv group, holding company in Guernsey',
    regulationShort: 'Labuan, BVI, Vanuatu, Mauritius, Cayman',
    regulation: [
      'Deriv publishes its licences on one page: the Labuan Financial Services Authority, the BVI Financial Services Commission, the Vanuatu Financial Services Commission, the Financial Services Commission of Mauritius and the Cayman Islands Monetary Authority. Its Malta entity is licensed by the MFSA for EU clients.',
      'That is real supervision, and more of it than any other broker here has. It is not the same as an FCA or ASIC licence: compensation schemes and complaint routes are thinner under offshore regulators.',
    ],
    hasLicence: true, minDeposit: 5, minTrade: 0.5,
    payout: 95, payoutNote: 'Up to 95% on a simple EUR/USD rise or fall trade. Contracts with longer odds show higher figures, sometimes above 200%.',
    expiry: '15 seconds to 365 days', longExpiry: true, assets: 80,
    demo: true, copy: true, mt: true, bonus: false,
    platforms: 'Own web and mobile apps, MT5, cTrader',
    fees: 'some', feesNote: 'Deposits are typically free. Withdrawal fees depend on the method and region.',
    warnings: [
      { authority: 'Chile, CMF', date: '22 April 2023', note: 'deriv.com listed as an unregistered entity offering financial services.', source: iscan(38507), primary: true },
    ],
    strengths: ['Licensed by several government regulators', 'Longest range of expiries in this group', 'Low $0.50 minimum stake on options'],
    drawbacks: ['Many clients are served by offshore entities', 'Options are not offered to EU retail clients', 'A large product range that can confuse beginners'],
    avoidIf: 'You live in the EU and want binary options, or you want one simple product and nothing else on screen.',
    sources: [BOR('deriv'), { label: 'Deriv regulatory information', url: 'https://deriv.com/regulatory' }, DT('deriv-com'), BO, WR],
  },
  {
    slug: 'olymptrade', name: 'Olymptrade', mark: 'Ol',
    bestFor: 'Low-cost practice before a small deposit',
    summary: 'A long-running fixed-time trading platform with a reported Vanuatu licence and no withdrawal fees of its own. Oversight is weak, and several authorities say it is not authorised in their countries.',
    founded: '2014', entity: 'Aollikus Limited, Vanuatu',
    regulationShort: 'Vanuatu VFSC (reported)',
    regulation: [
      'Reviewers report that Aollikus Limited, the company behind Olymptrade, holds a licence from the Vanuatu Financial Services Commission. One outlet could not find the brand in the register, so look the company up yourself before you deposit.',
      'Olymptrade also belongs to the Financial Commission. That is a private body that handles disputes. It is not a government regulator.',
    ],
    hasLicence: true, minDeposit: 10, minTrade: 1,
    payout: 93, payoutNote: 'Up to 93%, reported for the Pro tier, which needs a $2,000 deposit. Expect less on a starter account.',
    expiry: '5 seconds to 23 hours', longExpiry: false, assets: 116,
    demo: true, copy: false, mt: false, bonus: true,
    platforms: 'Own web and mobile apps',
    fees: 'none', feesNote: 'No withdrawal fees from the broker. Your payment provider may charge.',
    warnings: [
      { authority: 'India, RBI', date: '19 November 2025', note: 'Entry 28 on the Alert List of platforms not authorised for forex trading. The date is that of the list we read.', source: RBI, primary: true },
      { authority: 'Ukraine, NSSMC', date: '6 March 2024', note: 'Listed as an unlicensed entity offering financial services.', source: iscan(29343), primary: true },
      { authority: 'Malaysia, Securities Commission', note: 'Warned that Olymptrade is not authorised there.', source: DT('olymp-trade'), primary: false },
      { authority: 'Indonesia', note: 'Reported to have blocked access to the platform.', source: DT('olymp-trade'), primary: false },
    ],
    strengths: ['No broker withdrawal fees', 'Demo account needs only an email address', 'Operating since 2014'],
    drawbacks: ['Weak offshore oversight', 'Best payouts are tied to higher tiers', 'Flagged in several countries'],
    avoidIf: 'You need a regulator with the power to get your money back.',
    sources: [BOR('olymptrade'), DT('olymp-trade'), { label: 'BrokerChooser review', url: 'https://brokerchooser.com/broker-reviews/not-recommended/olymptrade' }, WR],
  },
  {
    slug: 'iq-option', name: 'IQ Option', mark: 'IQ',
    bestFor: 'A polished platform with a real demo',
    summary: 'A well-known platform with a CySEC-licensed European company. That licence does not cover binary options: EU clients cannot trade them, and everyone else signs up with a different entity.',
    founded: '2013', entity: 'IQ Option Europe Ltd in the EU. Elsewhere IQ Option LLC or Sky Ladder LLC, both offshore',
    regulationShort: 'CySEC for the EU entity only',
    regulation: [
      'The European company is licensed by CySEC under number 247/14. It offers CFDs, because binary options are banned for retail clients in the EU.',
      'If you can open a binary options account at IQ Option, you are dealing with the non-EU entity. One independent review says that entity holds no licence from a strong regulator. Do not count the CySEC badge as protection for a binary options account.',
    ],
    hasLicence: true, minDeposit: 10, minTrade: 1,
    payout: 95, payoutNote: 'Up to 95%, depending on the asset and the time of day.',
    expiry: '60 seconds to 1 month', longExpiry: true, assets: null,
    demo: true, copy: false, mt: false, bonus: true,
    platforms: 'Own web, desktop and mobile apps',
    fees: 'some', feesNote: 'One free withdrawal a month is reported, then 2% (from $1 to $30). Bank transfers are reported at $31.',
    warnings: [
      { authority: 'Ukraine, NSSMC', date: '6 March 2024', note: 'IQOPTION LTD listed as an unlicensed entity offering financial services.', source: iscan(29342), primary: true },
      { authority: 'India, RBI', date: '19 November 2025', note: 'Entry 25 on the Alert List of platforms not authorised for forex trading. The date is that of the list we read.', source: RBI, primary: true },
      { authority: 'South Africa, FSCA', date: '16 March 2023', note: 'Second warning about IQ OPTION LLC, after one in April 2022. Not authorised to provide financial services there.', source: { label: 'FSCA press release', url: 'https://www.fsca.co.za/_api/cr3ad_newses%288125680b-badb-f011-8544-7ced8d771bb0%29/cr3ad_document/$value' }, primary: true },
      { authority: 'Brazil, CVM', note: 'Warned that IQ Option is not authorised there.', source: DT('iq-option'), primary: false },
      { authority: 'New Zealand, FMA', note: 'Warned that IQ Option is not authorised there.', source: DT('iq-option'), primary: false },
      { authority: 'Singapore, MAS', note: 'Reported to have warned that IQ Option may be offering unauthorised services.', source: BOR('iq-option'), primary: false },
    ],
    strengths: ['Mature platform with strong charting', 'Free $10,000 demo with no deposit', 'Many trades can be sold before expiry'],
    drawbacks: ['CySEC licence does not cover binary options clients', 'Fees after the first monthly withdrawal', 'Flagged in several countries'],
    avoidIf: 'You are choosing it because of the CySEC licence.',
    sources: [BOR('iq-option'), { label: 'IQ Option website', url: 'https://iqoption.com/en' }, DT('iq-option'), { label: 'Investing in the Web review', url: 'https://investingintheweb.com/reviews/iq-option-review/' }, WR],
  },
  {
    slug: 'pocket-option', name: 'Pocket Option', mark: 'PO',
    promo: {
      percent: 50, code: 'WELCOME50', minDeposit: 10,
      terms: 'You must trade a set amount before bonus profits can be withdrawn. Read the current terms at Pocket Option before you accept. The bonus is optional.',
    },
    bestFor: 'Asset choice and copy trading',
    summary: 'A broad range of assets, copy trading and a $5 minimum. It also has one of the heaviest warning records in this group, including entries from the CFTC and ASIC.',
    founded: '2017', entity: 'FX Trading LLC, Costa Rica (reported)',
    regulationShort: 'None recognised',
    regulation: [
      'Pocket Option has no licence from a recognised financial regulator. BinaryOptions.net reports that its registration with the Mwali International Services Authority, in the Comoros, was suspended after the annual fee went unpaid. Some other sites still list it as active.',
      'The company behind the brand has changed more than once. The latest name reported is FX Trading LLC in Costa Rica. Check which name is in your client agreement.',
      'The American CFTC has two RED List entries connected to the brand. The list names foreign firms that appear to need registration in the US and do not have it. A listing is not a finding of fraud.',
    ],
    hasLicence: false, minDeposit: 5, minTrade: 1,
    payout: 92, payoutNote: 'Up to 92% on standard binaries. Deposits of $1,000 or more add about 2 points.',
    expiry: '3 seconds to 4 hours', longExpiry: false, assets: 180,
    demo: true, copy: true, mt: true, bonus: true,
    platforms: 'Own web and mobile apps, MT4, MT5',
    fees: 'none', feesNote: 'No deposit or withdrawal fees reported. Currency conversion may cost extra.',
    warnings: [
      { authority: 'India, RBI', date: '19 November 2025', note: 'Entry 37 on the Alert List of platforms not authorised for forex trading. The date is that of the list we read.', source: RBI, primary: true },
      { authority: 'Australia, ASIC', date: '20 July 2026', note: 'pocketoption.com listed as an unlicensed entity.', source: iscan(55144), primary: true },
      { authority: 'United States, CFTC', date: '6 July 2022', note: 'pocketoption.com added to the RED List of unregistered foreign firms.', source: red(241216), primary: true },
      { authority: 'United States, CFTC', date: '29 May 2025', note: 'PO Trade Ltd. added to the RED List.', source: red(255531), primary: true },
      { authority: 'United Kingdom, FCA', note: 'Listed as an unauthorised firm.', source: { label: 'FCA warning', url: 'https://www.fca.org.uk/news/warnings/pocketoption' }, primary: false },
      { authority: 'Nigeria, SEC', date: 'July 2025', note: 'Warned the public about an illegal operator.', source: { label: 'SEC Nigeria notice', url: 'https://www.sec.gov.ng/enforcements/keep-track-of-enforcement-updates/illegal-operator-pocket-option/' }, primary: false },
      { authority: 'Italy, CONSOB', date: 'February 2026', note: 'Reported to have ordered its websites blocked in Italy.', source: BOR('pocket-option'), primary: false },
      { authority: 'Canada, Alberta Securities Commission', note: 'Reported on its caution list.', source: BOR('pocket-option'), primary: false },
    ],
    strengths: ['More than 180 binary assets', 'Copy trading built into the platform', 'No withdrawal fees reported'],
    drawbacks: ['Warnings from regulators on several continents', 'Bonus terms demand heavy trading', 'Company name has changed several times'],
    avoidIf: 'You live in a country whose regulator has listed it, or you tend to chase bonuses.',
    sources: [BOR('pocket-option'), DT('pocket-option'), WR, BO],
  },
  {
    slug: 'quotex', name: 'Quotex', mark: 'Qx',
    bestFor: 'Simple platform and no transfer fees',
    summary: 'A clean, fast platform with high advertised payouts and no standard transfer fees. It has no recognised regulator behind it, and authorities in several countries have warned about it.',
    founded: null, entity: 'ON SPOT LLC GROUP, St Kitts and Nevis',
    regulationShort: 'None recognised',
    regulation: [
      'Quotex has no licence from a recognised financial regulator. The operating company is registered in St Kitts and Nevis, and was previously Maxbit LLC. A company registration is not a licence.',
      'If a payout is refused, no authority will step in for you. Keep your balance small and test a withdrawal early.',
    ],
    hasLicence: false, minDeposit: 10, minTrade: 1,
    payout: 98, payoutNote: 'Up to 98% advertised. Sources disagree on which account tier gets it.',
    expiry: '5 seconds to 4 hours', longExpiry: false, assets: 95,
    demo: true, copy: true, mt: false, bonus: true,
    platforms: 'Own web platform, Android app',
    fees: 'none', feesNote: 'No standard deposit or withdrawal fees. The client agreement is reported to allow a fee from the third withdrawal in a day, and 1% a day after 180 days without activity.',
    warnings: [
      { authority: 'India, RBI', date: '19 November 2025', note: 'Entry 35 on the Alert List of platforms not authorised for forex trading. The date is that of the list we read.', source: RBI, primary: true },
      { authority: 'Malaysia, Securities Commission', date: '7 May 2024', note: 'Listed for unlicensed dealing in securities.', source: iscan(30826), primary: true },
      { authority: 'Portugal, CMVM', date: '3 January 2023', note: 'Maxbit LLC and Awesomo Ltd listed as unlicensed under the Quotex name.', source: iscan(23328), primary: true },
      { authority: 'Poland, KNF', note: 'Stated that Quotex is not authorised there.', source: DT('quotex'), primary: false },
      { authority: 'Italy, CONSOB', note: 'Reported to have blacklisted some Quotex sites.', source: DT('quotex'), primary: false },
      { authority: 'Spain, CNMV', note: 'Reported to have warned that Quotex is not authorised there.', source: BOR('quotex-io'), primary: false },
      { authority: 'Ukraine, NSSMC', note: 'Reported to have warned that Quotex is not authorised there.', source: BOR('quotex-io'), primary: false },
    ],
    strengths: ['No standard deposit or withdrawal fees', 'Easy platform with a refillable demo', '$1 minimum trade'],
    drawbacks: ['No recognised regulator', 'Support mainly by ticket', 'Many clone sites use its name'],
    avoidIf: 'You plan to keep more in the account than you could stand to lose overnight.',
    sources: [BOR('quotex-io'), DT('quotex'), BO, WR],
  },
  {
    slug: 'binomo', name: 'Binomo', mark: 'Bi',
    bestFor: 'Short trades from a small balance',
    summary: 'A straightforward app with a $10 start and an open demo. Its only external oversight is a private dispute body, and regulators in Europe and Asia have flagged it.',
    founded: '2014', entity: 'Dolphin Corp, St Vincent and the Grenadines',
    regulationShort: 'None (Financial Commission member)',
    regulation: [
      'Binomo states that it is a category A member of the International Financial Commission. That gives you an independent route for complaints. It is a private organisation, so it cannot audit or shut down the broker.',
      'We found no licence from a government financial regulator. Binomo says it does not offer services to residents of Brazil.',
    ],
    hasLicence: false, minDeposit: 10, minTrade: 1,
    payout: 90, payoutNote: 'Up to 90%, as advertised on its website.',
    expiry: '1 minute to 1 hour', longExpiry: false, assets: 133,
    demo: true, copy: true, mt: false, bonus: true,
    platforms: 'Own web and mobile apps',
    fees: 'some', feesNote: 'The first withdrawal is usually free. In some countries a second one within 24 hours is reported to cost 10%.',
    warnings: [
      { authority: 'India, RBI', date: '19 November 2025', note: 'Entry 4 on the Alert List of platforms not authorised for forex trading. The date is that of the list we read.', source: RBI, primary: true },
      { authority: 'Malaysia, Securities Commission', date: '9 November 2024', note: 'Listed for unlicensed dealing in securities.', source: iscan(35204), primary: true },
      { authority: 'Ukraine, NSSMC', date: '6 March 2024', note: 'Listed as an unlicensed entity offering financial services.', source: iscan(29344), primary: true },
      { authority: 'Cyprus, CySEC', date: '2019', note: 'Named binomo.com as unauthorised. Binomo told Finance Magnates it never claimed a CySEC licence.', source: { label: 'Finance Magnates report', url: 'https://www.financemagnates.com/forex/regulation/cysec-flags-binomo-com-as-an-unauthorised-entity/' }, primary: false },
      { authority: 'Indonesia, Bappebti', date: '2021', note: 'Reported to have blocked its domains.', source: DT('binomo'), primary: false },
    ],
    strengths: ['Demo open to everyone', 'Independent dispute body', 'Wide choice of local payment methods'],
    drawbacks: ['No government regulator', 'A second withdrawal in a day can cost 10%', 'Perks push you toward $500 and $1,000 balances'],
    avoidIf: 'You want expiries longer than an hour, or you are in Brazil.',
    sources: [BOR('binomo'), { label: 'Binomo website', url: 'https://binomo.com/en' }, DT('binomo'), WR],
  },
  {
    slug: 'stockity', name: 'Stockity', mark: 'St',
    bestFor: 'Small trades with an entry in a licence register',
    summary: 'A fixed-time trading platform with a $10 start and a company we found in the Vanuatu licence register. Standard accounts get payouts of up to 83%, and taking money out before you have traded enough costs 10%.',
    founded: '2022 (reported)', entity: 'Verte Securities Limited, Vanuatu (700726)',
    regulationShort: 'Vanuatu VFSC',
    regulation: [
      'Stockity is run by Verte Securities Limited. We found the company in the Vanuatu Financial Services Commission\'s list of licensed financial dealers, under number 700726 and marked active, on 31 December 2026. The register names the company. It does not name the Stockity brand or its websites.',
      'Vanuatu is a light, offshore regulator. The client agreement sends disputes to the courts of Vanuatu, which is a long way to go over a small balance.',
      'Stockity also shows a badge from Trusted by Traders and calls it an "independent, impartial regulatory body". It is not a government regulator, so do not count it as a second licence.',
    ],
    hasLicence: true, minDeposit: 10, minTrade: 1,
    payout: 83, payoutNote: 'Up to 83% on a Standard account, 84% on Gold and 85% on VIP and Platinum, as stated on its website.',
    expiry: '5 seconds or longer', longExpiry: false, assets: 120,
    demo: true, copy: true, mt: false, bonus: true,
    platforms: 'Own web and mobile apps',
    fees: 'heavy', feesNote: '10% if you withdraw before trading more than twice your deposit. In India and Vietnam a second withdrawal within 24 hours costs 10%, in Indonesia 5% and in Ukraine 2%. $30 a month after 90 days without activity.',
    warnings: [
      { authority: 'Ukraine, NSSMC', date: '14 April 2025', note: 'stockity.id/ua listed as an unlicensed entity offering financial products.', source: iscan(37134), primary: true },
    ],
    strengths: ['Company listed in the Vanuatu licence register', '$10 minimum deposit and $1 minimum trade', '$10,000 demo account'],
    drawbacks: ['10% fee if you withdraw before trading twice your deposit', 'Payouts of up to 83% on a Standard account', '$30 monthly fee after 90 days without activity'],
    avoidIf: 'You want to deposit, look around and take your money back out. That costs 10% here.',
    sources: [{ label: 'Stockity client agreement', url: 'https://stockity2.com/en/legal/agreement' }, { label: 'Stockity account statuses', url: 'https://stockity2.com/en/features/statuses' }, { label: 'Stockity licence and company details', url: 'https://stockity2.com/en/legal/regulations' }, { label: 'Stockity copy trading agreement', url: 'https://stockity2.com/en/legal/copy-trading-agreement' }, { label: 'VFSC list of licensed financial dealers', url: 'https://www.vfsc.vu/financial-dealers-licensee-list/' }, iscan(37134), { label: 'TrustyOptions review', url: 'https://trustyoptions.com/binary-options/stockity' }, { label: 'WikiFX profile', url: 'https://www.wikifx.com/en/dealer/2364721101.html' }],
    checked: { date: '2026-12-31', label: '31 December 2026' },
  },
  {
    slug: 'world-forex', name: 'World Forex', mark: 'WF',
    bestFor: 'Trading binary contracts inside MetaTrader',
    summary: 'A forex broker that also sells "digital contracts" through MT4, with a $1 minimum. The company is registered in Saint Lucia, which is not the same as being regulated.',
    founded: '2007', entity: 'Exispro LTD, Saint Lucia (2023-00137)',
    regulationShort: 'None (company registration only)',
    regulation: [
      'DayTrading.com reports that World Forex now operates through Exispro LTD, a company registered in Saint Lucia. Older reviews cite registrations in St Vincent and the British Virgin Islands.',
      'Review sites contradict each other on licences, and we could not confirm any of them. Treat it as unregulated until you find an entry in an official register.',
    ],
    hasLicence: false, minDeposit: 1, minTrade: 1,
    payout: 100, payoutNote: 'Up to 100% on American-style contracts and 85% on European-style contracts.',
    expiry: '60 seconds to 7 days', longExpiry: true, assets: 43,
    demo: true, copy: true, mt: true, bonus: true,
    platforms: 'MT4, MT5, own app',
    fees: 'some', feesNote: 'Most withdrawal methods are reported to cost 1% to 4% plus a fixed charge.',
    warnings: [],
    strengths: ['Binary contracts inside MT4', 'Expiries up to seven days', '$1 minimum deposit'],
    drawbacks: ['No licence we could confirm', 'Withdrawal fees', 'No binary contracts on stock indices or crypto'],
    avoidIf: 'You would be tempted by high-leverage forex in the same account.',
    sources: [BOR('world-forex'), { label: 'World Forex website', url: 'https://wforex.com/' }, DT('world-forex')],
  },
  {
    slug: 'closeoption', name: 'CloseOption', mark: 'CO',
    bestFor: 'Longer expiries on a basic platform',
    summary: 'A Georgian broker with expiries up to a month. Small accounts get low payouts, some withdrawals are expensive, and it has been on the CFTC RED List since 2022.',
    founded: '2013', entity: 'Based in Tbilisi, Georgia',
    regulationShort: 'Claims registration in Georgia',
    regulation: [
      'CloseOption says it is registered with the National Bank of Georgia under number B2-08/3647. BinaryOptions.net looked in the bank\'s list of licensed brokerage companies and found neither the broker nor the number.',
      'The CFTC added closeoption.com to its RED List of unregistered foreign firms on 6 July 2022.',
    ],
    hasLicence: false, minDeposit: 5, minTrade: 1,
    payout: 76, payoutNote: 'Up to 76% to 79% for balances below $1,000, depending on the source. Payouts above 90% need $50,000 or more.',
    expiry: '30 seconds to 1 month', longExpiry: true, assets: 20,
    demo: true, copy: false, mt: false, bonus: true,
    platforms: 'Own web platform',
    fees: 'heavy', feesNote: 'Reported: 5% on PayPal deposits, 10% on PayPal withdrawals, $100 to $300 for bank wires.',
    warnings: [
      { authority: 'United States, CFTC', date: '6 July 2022', note: 'closeoption.com added to the RED List of unregistered foreign firms.', source: red(240996), primary: true },
    ],
    strengths: ['Expiries up to one month', '$100,000 demo balance', '$1 minimum trade'],
    drawbacks: ['76% payout ceiling on small accounts', 'Costly PayPal and wire withdrawals', 'Bonus blocks all withdrawals until you trade 20 times the deposit'],
    avoidIf: 'You have a small account. The payout tier works against you.',
    sources: [BOR('closeoption'), DT('closeoption')],
  },
  {
    slug: 'gc-option', name: 'GC Option', mark: 'GC',
    bestFor: 'MT4 users who want binary options only',
    summary: 'A small binary options spin-off of Grand Capital with about 35 assets and MT4 from $100. It is unregulated, and more than half of its withdrawal methods carry a fee.',
    founded: '2012 or 2014, sources differ', entity: 'Part of Grand Capital. Sources place it in St Vincent or the Seychelles',
    regulationShort: 'None (company registration only)',
    regulation: [
      'GC Option is unregulated. DayTrading.com places it in St Vincent and the Grenadines, and BinaryOptions.net in the Seychelles. Neither found a licence.',
      'BinaryOptions.net says a support agent first claimed the broker was regulated, then admitted that was wrong. Its parent company belongs to the Financial Commission, but that body is reported to refuse complaints about GC Option.',
      'We found no official warning that names GC Option. For a small broker that may only mean nobody has looked closely.',
    ],
    hasLicence: false, minDeposit: 10, minTrade: 1,
    payout: 86, payoutNote: 'Up to 86% on EUR/USD. Metals and crypto are reported at around 60%.',
    expiry: '1 minute to 48 hours', longExpiry: true, assets: 35,
    demo: true, copy: false, mt: true, bonus: true,
    platforms: 'Own web platforms, MT4 from $100',
    fees: 'some', feesNote: 'Cards are reported at 3% to 4.5%, bank methods up to 1.5%. A $300 monthly inactivity fee is also reported.',
    warnings: [],
    strengths: ['One of few binary brokers with MT4', 'Expiries up to 48 hours', '$1 minimum trade'],
    drawbacks: ['Unregulated', '$300 monthly inactivity fee reported', 'Most withdrawal methods charge a fee'],
    avoidIf: 'You want a broad choice of markets or any regulator at all.',
    sources: [BOR('gcoption'), { label: 'GC Option website', url: 'https://gcoption.com/' }, DT('gc-option')],
  },
];

export const breakEven = (payout: number) => 100 / (100 + payout) * 100;

/* No scores. The rule: licence held, then fewest alerts, then lowest deposit, then name. The quiz uses this order to settle ties. */
export const byRule = raw
  .map((b) => {
    const link = (affiliate as unknown as Record<string, { url: string; affiliate: boolean }>)[b.slug];
    return { ...b, d: details[b.slug], x: extras[b.slug], isAffiliate: link.affiliate, warningCount: new Set(b.warnings.map((w) => w.authority)).size };
  })
  .sort((a, b) => Number(b.hasLicence) - Number(a.hasLicence) || a.warningCount - b.warningCount || a.minDeposit - b.minDeposit || a.name.localeCompare(b.name));

/** Lists open with the brokers the site owner chose, in this order. The rest follow the rule. The site says so wherever it explains the order. */
const lead = ['deriv', 'quotex', 'iq-option'];
const place = (slug: string) => (lead.includes(slug) ? lead.indexOf(slug) : lead.length);
export const brokers = [...byRule].sort((a, b) => place(a.slug) - place(b.slug));

export type ListedBroker = (typeof brokers)[number];
