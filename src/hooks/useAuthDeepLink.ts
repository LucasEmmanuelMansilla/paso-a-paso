import { useEffect } from 'react';
import { Linking } from 'react-native';
import { consumeAuthDeepLink } from '../application/auth';

export function useAuthDeepLink(): void {
  useEffect(() => {
    let cancelled = false;
    const handle = (url: string | null | undefined) => {
      if (cancelled || !url) {
        return;
      }
      consumeAuthDeepLink(url);
    };
    Linking.getInitialURL()
      .then(handle)
      .catch(() => undefined);
    const subscription = Linking.addEventListener('url', event => handle(event.url));
    return () => {
      cancelled = true;
      subscription.remove();
    };
  }, []);
}
