// Lock-screen, notification and calendar text never shows an amount (HANDOFF rule 9). An amount: digits with thousands separators (comma, dot, space, apostrophe) and decimals, next to a currency sign,
// a currency code or a currency word, on either side. Anything that looks like money goes, whatever the locale.
const NUM = String.raw`\d{1,3}(?:[,.' \u00a0\u2019]\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?`;
const SIGN = String.raw`[$€£¥₹₩₽₺₪₫฿₱₦₴]|R\$|kr\.?`;
const CODE = String.raw`USD|EUR|GBP|CAD|AUD|NZD|CHF|JPY|CNY|RMB|INR|MXN|BRL|SEK|NOK|DKK|PLN|SGD|HKD|KRW|ZAR|TRY|ILS`;
const WORD = String.raw`dollars?|bucks|euros?|pounds?|quid|yen|yuan|rupees?|pesos?|francs?|kronor|kroner|won`;
// A fresh RegExp each call: a shared global one keeps lastIndex between uses.
export const MONEY = () =>
  new RegExp(String.raw`(?:-?(?:${SIGN})\s?-?(?:${NUM})|\b(?:${CODE})\s?(?:${NUM})|(?:${NUM})\s?(?:${SIGN}|\b(?:${CODE}|${WORD})\b))`, "gi");
