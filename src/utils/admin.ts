import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

// Se pregunta una vez por visita, no en cada pantalla.
const asked = new Map<string, Promise<boolean>>();

function ask(uid: string) {
  if (!asked.has(uid)) {
    asked.set(
      uid,
      getDoc(doc(db, 'admins', uid))
        .then((s) => s.exists())
        .catch(() => {
          asked.delete(uid);
          return false;
        })
    );
  }
  return asked.get(uid)!;
}

/**
 * ¿Es el administrador de Bizly Store? null mientras se averigua. Solo decide qué se
 * dibuja: los datos los protege firestore.rules, que no se los entrega a nadie más.
 */
export function useIsAdmin(uid?: string): boolean | null {
  const [is, setIs] = useState<boolean | null>(null);
  useEffect(() => {
    if (!uid) return;
    let on = true;
    ask(uid).then((v) => on && setIs(v));
    return () => {
      on = false;
    };
  }, [uid]);
  return is;
}
