import { useState } from 'react';
import { errorMessage } from '../api';

// Busy / error / done state for a settings form. `run(fn, message)` returns true when fn worked.
export default function useSave() {
  const [state, setState] = useState({ busy: false, error: '', done: '' });
  const run = async (fn, message = 'Saved') => {
    setState({ busy: true, error: '', done: '' });
    try {
      await fn();
      setState({ busy: false, error: '', done: message });
      return true;
    } catch (err) {
      setState({ busy: false, error: errorMessage(err), done: '' });
      return false;
    }
  };
  const fail = (error) => setState({ busy: false, error, done: '' });
  const clear = () => setState((s) => (s.done || s.error ? { busy: s.busy, error: '', done: '' } : s));
  return { status: state, run, fail, clear };
}
