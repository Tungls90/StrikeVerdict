/* Screenshots placed inside review sections. Files live in public/shots/<slug>-<n>.webp */
export type Figure = { at: 'company' | 'contracts' | 'platform' | 'features' | 'payments' | 'bonuses' | 'support'; n: number; w: number; h: number; alt: string; note: string; from: [label: string, url: string] };
const IQ = 'https://blog.iqoption.com/en/', OL = 'https://blog.olymptrade.com/education/5-olymp-trade-analysis-tools-you-might-have-overlooked';
const PO: [string, string] = ['Google Play', 'https://play.google.com/store/apps/details?id=com.pocketoption.broker'];
export const figures: Record<string, Figure[]> = {
  deriv: [
    { at: 'contracts', n: 5, w: 616, h: 464, alt: 'Deriv Trader menu for choosing a trade type', note: 'Pick the contract type before you set a stake. Accumulators, vanillas and turbos are not binary options.', from: ['Deriv', 'https://deriv.com/trading-platforms/deriv-trader'] },
    { at: 'platform', n: 4, w: 1200, h: 794, alt: 'Deriv SmartTrader order form with rise and fall buttons, stake and payout', note: 'SmartTrader, which opens without an account. The stake and payout are shown before you buy.', from: ['our capture of the public page, 29 December 2026', 'https://dsmarttrader.deriv.com/'] },
    { at: 'features', n: 6, w: 1200, h: 1200, alt: 'DBot quick strategy form with a list of ready-made strategies', note: 'DBot offers Martingale, which raises the stake after each loss. It can empty an account in one bad run.', from: ['Deriv', 'https://deriv.com/trading-platforms/deriv-bot'] }],
  quotex: [{ at: 'bonuses', n: 4, w: 675, h: 1200, alt: 'Quotex app promo market with codes and cashback', note: 'The promo market. "Risk free" is the broker\'s wording, so read the conditions first.', from: ['Google Play', 'https://play.google.com/store/apps/details?id=io.quotex.x'] }],
  'iq-option': [
    { at: 'platform', n: 4, w: 1024, h: 489, alt: 'IQ Option trading room with numbered arrows on the main controls', note: 'The trading room. Assets are at the top, chart tools on the left and the order panel on the right.', from: ['IQ Option blog', IQ + 'iq-option-for-beginners-the-full-guide/'] },
    { at: 'platform', n: 5, w: 1024, h: 474, alt: 'IQ Option with several charts open in the light theme', note: 'Several charts on one screen, in the light theme.', from: ['IQ Option blog', IQ + 'iq-option-for-beginners-the-full-guide/'] },
    { at: 'payments', n: 6, w: 751, h: 501, alt: 'IQ Option account menu with Withdraw Funds highlighted', note: 'Withdrawals are in the menu under your profile picture.', from: ['IQ Option blog', IQ + 'how-to-withdraw-from-iq-option-iq-option-withdrawal-methods/'] }],
  olymptrade: [
    { at: 'platform', n: 4, w: 1200, h: 750, alt: 'Olymptrade web platform with a candle chart and up and down buttons', note: 'The web platform with a fixed time trade ready to place.', from: ['Olymptrade', 'https://olymptrade.com/pages/trading/account/free-demo/'] },
    { at: 'platform', n: 5, w: 1200, h: 664, alt: 'Olymptrade indicator menu beside a chart', note: 'The indicator menu. This picture shows an older design.', from: ['Olymptrade blog', OL] },
    { at: 'features', n: 6, w: 1200, h: 609, alt: 'Olymptrade insights panel with short news items beside a chart', note: 'Insights appear beside the chart. This picture shows an older design.', from: ['Olymptrade blog', OL] }],
  'pocket-option': [
    { at: 'company', n: 4, w: 1095, h: 850, alt: 'Pocket Option home page', note: 'The home page. Check the address before you type a password.', from: ['our capture of the public page, 29 December 2026', 'https://pocketoption.com/en/'] },
    { at: 'platform', n: 6, w: 675, h: 1200, alt: 'Pocket Option app chart held in a hand', note: 'The Android app.', from: PO },
    { at: 'support', n: 5, w: 675, h: 1200, alt: 'Pocket Option app support chat list', note: 'Support chat sits next to community chats. Do not mix them up.', from: PO }],
  binomo: [{ at: 'bonuses', n: 4, w: 1200, h: 565, alt: 'Binomo home page with a prize pool promotion', note: 'A prize promotion on the home page. Offers like this reward people who trade more.', from: ['our capture of the public page, 29 December 2026', 'https://binomo.com/en'] }],
  'world-forex': [
    { at: 'platform', n: 2, w: 580, h: 317, alt: 'MetaTrader 4 with a price list and an order window', note: 'MetaTrader 4, where the binary contracts are added by plugin.', from: ['World Forex', 'https://wforex.com/demo-account'] },
    { at: 'platform', n: 3, w: 579, h: 317, alt: 'MetaTrader 4 on a tablet and a phone', note: 'MetaTrader 4 on mobile devices.', from: ['World Forex', 'https://wforex.com/demo-account'] },
    { at: 'features', n: 4, w: 1200, h: 574, alt: 'World Forex calculator for European and American digital contracts', note: 'The payout calculator on the website.', from: ['our capture of the public page, 29 December 2026', 'https://wforex.com/digital-contracts'] }],
};
