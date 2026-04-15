import React from 'react';
import { Text, type TextProps } from 'react-native';
import { formatCurrency } from '@/utils/formatCurrency';

interface Props extends TextProps {
  amount: number;
  currency?: string;
}

export function CurrencyText({ amount, currency = 'CNY', style, ...rest }: Props) {
  return (
    <Text style={style} {...rest}>
      {formatCurrency(amount, currency)}
    </Text>
  );
}
