import type React from 'react';
import { useEffect, useRef } from 'react';
import type { TextInput } from 'react-native';

type TextInputHandle = React.ComponentRef<typeof TextInput>;

/**
 * Focus a text field once its sheet has slid in. `autoFocus` alone is
 * unreliable inside a modal (notably on the web), so focus it after a beat.
 */
export function useAutoFocus(enabled = true, delay = 280) {
  const ref = useRef<TextInputHandle>(null);
  useEffect(() => {
    if (!enabled) return;
    const t = setTimeout(() => ref.current?.focus(), delay);
    return () => clearTimeout(t);
  }, [enabled, delay]);
  return ref;
}
