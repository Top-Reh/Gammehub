import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// The router keeps the old scroll position when the page changes; start each new
// page at the top instead (links with a #hash are left to scroll to their target).
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}
