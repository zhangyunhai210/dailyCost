export interface Currency {
  code: string;
  symbol: string;
  name: string;
}

export interface ExchangeRate {
  base: string;
  target: string;
  rate: number;
  fetchedAt: number;
}

export const SUPPORTED_CURRENCIES: Currency[] = [
  { code: 'CNY', symbol: '¥', name: '人民币' },
  { code: 'USD', symbol: '$', name: '美元' },
  { code: 'EUR', symbol: '€', name: '欧元' },
  { code: 'JPY', symbol: '¥', name: '日元' },
  { code: 'GBP', symbol: '£', name: '英镑' },
  { code: 'HKD', symbol: 'HK$', name: '港元' },
];
