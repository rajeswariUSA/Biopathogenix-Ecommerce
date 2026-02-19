"use client";

import { CardElement } from '@stripe/react-stripe-js';
import { StripeCardElementOptions } from '@stripe/stripe-js';

interface StripeCardInputProps {
  onReady?: () => void;
  onChange?: (complete: boolean, error?: string) => void;
}

const CARD_ELEMENT_OPTIONS: StripeCardElementOptions = {
  style: {
    base: {
      fontSize: '16px',
      color: '#424770',
      fontFamily: '"Helvetica Neue", Helvetica, sans-serif',
      '::placeholder': {
        color: '#aab7c4',
      },
      padding: '12px',
    },
    invalid: {
      color: '#ef4444',
      iconColor: '#ef4444',
    },
  },
  hidePostalCode: true, // We collect billing address separately
};

export default function StripeCardInput({ onReady, onChange }: StripeCardInputProps) {
  const handleChange = (event: any) => {
    if (onChange) {
      onChange(event.complete, event.error?.message);
    }
  };

  return (
    <div className="w-full border-2 border-gray-300 bg-white p-3 rounded-md focus-within:border-blue-500">
      <CardElement 
        options={CARD_ELEMENT_OPTIONS}
        onReady={onReady}
        onChange={handleChange}
      />
    </div>
  );
}
