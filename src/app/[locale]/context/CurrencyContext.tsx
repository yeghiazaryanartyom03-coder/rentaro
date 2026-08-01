// context/CurrencyContext.tsx
'use client';

import React, { createContext, useContext, useState, useEffect, startTransition } from 'react';

export type CurrencyType = 'USD' | 'AMD' | 'RUB';

interface CurrencyContextType {
  currency: CurrencyType;
  setCurrency: (currency: CurrencyType) => void;
  formatPrice: (prices: { usd: number; amd: number; rub: number }) => string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const CurrencyProvider = ({ children }: { children: React.ReactNode }) => {
  const [currency, setCurrency] = useState<CurrencyType>('USD');

  // Исправленный эффект с использованием startTransition
  useEffect(() => {
    const savedCurrency = localStorage.getItem('rentaro_currency') as CurrencyType;
    if (savedCurrency) {
      startTransition(() => {
        setCurrency(savedCurrency);
      });
    }
  }, []);

  const handleCurrencyChange = (newCurrency: CurrencyType) => {
    setCurrency(newCurrency);
    localStorage.setItem('rentaro_currency', newCurrency);
  };

  const formatPrice = (prices: { usd: number; amd: number; rub: number }) => {
    switch (currency) {
      case 'AMD':
        return `${prices.amd.toLocaleString('hy-AM')} ֏`;
      case 'RUB':
        return `${prices.rub.toLocaleString('ru-RU')} ₽`;
      case 'USD':
      default:
        return `$${prices.usd.toLocaleString('en-US')}`;
    }
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency: handleCurrencyChange, formatPrice }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency должен использоваться внутри CurrencyProvider');
  }
  return context;
};