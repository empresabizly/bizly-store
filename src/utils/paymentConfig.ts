import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { PaymentConfig } from '../types';

/** Datos de cobro que el administrador escribió en su panel (config/pagos). */
export function usePaymentConfig(): PaymentConfig | null {
  const [config, setConfig] = useState<PaymentConfig | null>(null);
  useEffect(() => {
    getDoc(doc(db, 'config', 'pagos'))
      .then((s) => setConfig(s.exists() ? (s.data() as PaymentConfig) : {}))
      .catch(() => setConfig({}));
  }, []);
  return config;
}
