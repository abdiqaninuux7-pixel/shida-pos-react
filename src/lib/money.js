// Currency helpers. All product prices and minimum prices are stored in USD;
// the branch decides which currencies a sale may use and the exchange rates.
const SYMBOLS = { USD: '$', GBP: '£', SLSH: 'SLSH ' };
export const CURRENCY_NAMES = { USD: 'US Dollar', GBP: 'British Pound', SLSH: 'Somaliland Shilling' };

// How many USD one unit of `currency` is worth at this branch.
export function rateToUSD(branch, currency) {
  const c = String(currency || 'USD').toUpperCase();
  if (c === 'GBP') return Number(branch?.gbp_to_usd_rate || 1.3348);
  if (c === 'SLSH') return 1 / Math.max(1, Number(branch?.usd_to_slsh_rate || 11600));
  return 1;
}

// Multiply a USD amount by this to get the amount in `currency`.
export function fxFactor(branch, currency) {
  return 1 / Math.max(0.00000001, rateToUSD(branch, currency));
}

export function formatMoney(value, currency = 'USD') {
  const c = String(currency || 'USD').toUpperCase();
  const n = Number(value || 0);
  const s = n.toLocaleString('en-US', { minimumFractionDigits: c === 'SLSH' ? 0 : 2, maximumFractionDigits: 2 });
  return (SYMBOLS[c] || `${c} `) + s;
}

export function currencySymbol(c) {
  return c === 'USD' ? '$' : c === 'GBP' ? '£' : 'SL';
}

export function allowedCurrencies(branch) {
  const list = Array.isArray(branch?.allowed_currencies) && branch.allowed_currencies.length ? branch.allowed_currencies : ['USD'];
  return list.map((c) => String(c).toUpperCase());
}

export function defaultCurrency(branch) {
  const allowed = allowedCurrencies(branch);
  const base = String(branch?.base_currency || allowed[0] || 'USD').toUpperCase();
  return allowed.includes(base) ? base : allowed.includes('USD') ? 'USD' : allowed[0];
}

// Payment methods by branch code (mirrors the database checks).
export function paymentMethods(branch) {
  const code = branch?.code;
  const currencies = allowedCurrencies(branch);
  const base = code === 'UK'
    ? [['cash', 'CASH', 'fa-money-bill-wave'], ['card', 'CARD', 'fa-credit-card'], ['bank', 'BANK TRANSFER', 'fa-building-columns'], ['other', 'OTHER', 'fa-wallet']]
    : code === 'HGE'
      ? [['zaad', 'ZAAD SERVICE', 'fa-mobile-screen-button'], ['edahab', 'EDAHAB SERVICE', 'fa-mobile-screen-button'], ['sucaad_phone', 'SUCAAD PHONE', 'fa-mobile-screen-button'], ['sucaad_wallet', 'SUCAAD WALLET', 'fa-wallet']]
      : [['zaad', 'ZAAD SERVICE', 'fa-mobile-screen-button'], ['edahab', 'EDAHAB SERVICE', 'fa-mobile-screen-button']];
  return base.map(([method, title, icon]) => ({
    method, title, icon,
    currencies: method === 'sucaad_wallet' ? ['USD'] : method === 'sucaad_phone' ? ['USD', 'SLSH'].filter((c) => currencies.includes(c)) : currencies,
  }));
}

export function salePrice(regular, type, value, active) {
  const base = Math.max(0, Number(regular) || 0);
  const amount = Math.max(0, Number(value) || 0);
  if (!active) return Number(base.toFixed(2));
  const discounted = type === 'percentage' ? base * (1 - Math.min(amount, 100) / 100) : base - amount;
  return Number(Math.max(0, discounted).toFixed(2));
}

export function discountLabel(type, value) {
  const v = Math.max(0, Number(value) || 0);
  return type === 'percentage' ? `${v}% OFF` : `$${v.toFixed(2)} OFF`;
}
