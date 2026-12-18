import { useState } from 'react';
import type { Credentials } from './inbox';

export function useIdentityForm(authenticate: (credentials: Credentials, register: boolean) => Promise<boolean>) {
  const [credentials, setCredentials] = useState<Credentials>({ username: '', password: '', name: '' });
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);

  function change(key: keyof Credentials, value: string) {
    setCredentials((previous) => ({ ...previous, [key]: value }));
  }

  async function submit() {
    if (busy) return;
    setBusy(true);
    try {
      if (await authenticate(credentials, register)) change('password', '');
    } finally {
      setBusy(false);
    }
  }

  return {
    credentials,
    register,
    busy,
    change,
    submit,
    toggle: () => {
      change('password', '');
      setRegister((previous) => !previous);
    }
  };
}
