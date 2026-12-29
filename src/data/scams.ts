/* Scam warnings. `basis` says how strong the evidence is:
   'court'  = a court ruling or regulator action we opened ourselves
   'review' = another publication's investigation. We repeat its findings and name it. Never write "is a scam" for these. */
export type Scam = {
  slug: string; name: string; also?: string; kind: 'Broker' | 'Signals'; basis: 'court' | 'review';
  date: string; iso: string; summary: string; findings: string[]; lesson: string[]; source: { label: string; url: string };
};

export const scams: Scam[] = [
  {
    slug: 'sweetex-ai', name: 'Sweetex AI', also: 'Sweetex', kind: 'Signals', basis: 'review', date: '11 August 2026', iso: '2026-08-11',
    summary: 'A signal service on Telegram that advertises a 96.4% win rate and sends users to a broker.',
    findings: ['It claims 85% accuracy and a 96.4% win rate, with no audited record behind either figure.', 'It appears to earn money when users sign up with Quotex, so it gains whether or not the signals work.', 'It says it has more than 10,000 active traders. The Telegram group showed 6,375 members when the reviewers joined.', 'Its two web addresses were registered in April and August 2025.'],
    lesson: ['A free signal group that insists on one broker is usually paid by that broker. Ask how it makes money before you follow a single trade.', 'If anyone could win 96% of trades, they would not need subscribers.'],
    source: { label: 'BinaryOptions.net safety assessment', url: 'https://www.binaryoptions.net/scams/sweetex' },
  },
  {
    slug: 'betabinary', name: 'BetaBinary', kind: 'Broker', basis: 'review', date: '22 May 2026', iso: '2026-05-22',
    summary: 'A platform aimed at Kenyan traders with no company details and advertised payouts of up to 950%.',
    findings: ['The reviewers found no company name, no licence and legal pages that did not work.', 'It advertises more than 100 assets but showed 12.', 'It appeared in April 2026 and closely resembles TagOption, a site the same reviewers had already warned about.', 'The name is close to Binary.com, the old name of Deriv.'],
    lesson: ['A 950% payout is many times what the market pays. An offer like that exists to get a deposit, not to be paid out.', 'When a site gets bad press, the same people can open again under a new name. Check how old the domain is.'],
    source: { label: 'BinaryOptions.net review', url: 'https://www.binaryoptions.net/reviews/betabinary' },
  },
  {
    slug: 'tickz', name: 'Tickz', kind: 'Broker', basis: 'review', date: '12 May 2026', iso: '2026-05-12',
    summary: 'A real platform that tells beginners to "get ready to make a fortune". Users complain about unpaid withdrawals.',
    findings: ['The reviewers called its marketing misleading and its support evasive.', 'They read several complaints from users who said withdrawals had not been paid.', 'Its operator, Trusteo Ltd, appears in an offshore register with a licence end date of 17 February 2025.', 'Support would not confirm that the products are binary options, although they work in the same way.'],
    lesson: ['Look at the end date on a licence, not only the status.', 'No honest firm promises a fortune from a product on which most people lose.'],
    source: { label: 'BinaryOptions.net review', url: 'https://www.binaryoptions.net/tickz' },
  },
  {
    slug: 'tagoption', name: 'TagOption', kind: 'Broker', basis: 'review', date: '17 April 2026', iso: '2026-04-17',
    summary: 'Launched in January 2026 and claimed more than a million traders. It would not say who runs it.',
    findings: ['The website gives no company name, office or licence number.', 'Support said it was regulated but would not name the regulator.', 'Chart tools did not work in the reviewers\' tests.', 'All three reviews they found on Trustpilot were complaints about scams or withdrawals.'],
    lesson: ['Ask two questions before you deposit: what is the company called, and who regulates it? If chat dodges either one, leave.'],
    source: { label: 'BinaryOptions.net review', url: 'https://www.binaryoptions.net/tagoption' },
  },
  {
    slug: 'bigoption-binarybook-binaryonline', name: 'BigOption, BinaryBook and BinaryOnline', also: 'Yukom Communications', kind: 'Broker', basis: 'court', date: '29 January 2025', iso: '2025-01-29',
    summary: 'A US court ordered the group behind these brands to pay more than $451 million for fraud.',
    findings: ['The court found that the group ran a global binary options fraud from March 2014 to August 2019.', 'Sales staff lied about their names, their experience and where they were calling from.', 'Bonuses and "risk-free trades" were used to stop people withdrawing.', 'The platform\'s risk settings were changed to limit or prevent winning trades.', 'The order was for $112.9 million in restitution and a $338.7 million penalty. In a separate criminal case, one of the people involved was sentenced to 20 years in prison.'],
    lesson: ['This case shows that the common complaints can be true: fake advisers, bonus traps and a rigged platform.', 'A phone adviser who pushes you to deposit more is the clearest sign to stop.'],
    source: { label: 'CFTC press release 9040-25', url: 'https://www.cftc.gov/PressRoom/PressReleases/9040-25' },
  },
  {
    slug: 'banc-de-binary', name: 'Banc de Binary', kind: 'Broker', basis: 'court', date: '9 March 2016', iso: '2016-03-09',
    summary: 'Once one of the best-known brands. A US court ordered it to repay $7.1 million to American customers.',
    findings: ['The CFTC sued in June 2013 for selling illegal off-exchange options to US customers.', 'A consent order in February 2016 required $7.1 million in restitution and a $2 million penalty.', 'The companies were based in Cyprus, Israel and the Seychelles.', 'The order permanently banned them from offering off-exchange binary options to US customers.'],
    lesson: ['A famous name and heavy advertising do not make a broker safe or legal in your country.'],
    source: { label: 'CFTC press release 7336-16', url: 'https://www.cftc.gov/PressRoom/PressReleases/7336-16' },
  },
];

/* Older names other reviewers say to avoid. We list them as reported, without adding claims of our own. */
export const reported = {
  brokers: ['Beeoptions', 'Binaryinternational.com', 'Brokeragecapital.com', 'Bull Option', 'CryptoTradefx360', 'NYStockOptions.com', 'Option-World', 'OptionRally', 'Safe24Option', 'TraderXP', 'Vault Options'],
  signals: ['650System', 'Ataraxia 7', 'Binary-Option-Robot', 'Faunus Analytics', 'FB Wealth Group', 'Lone Wolf Signals', 'Profit Binary', 'Signal Index', 'TheBinarySignals.com'],
};
