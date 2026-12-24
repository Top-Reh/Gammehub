import { useSyncExternalStore } from 'react';
import { canOfferInstall, installVersion, isInstalled, isIphone, onInstallChange } from './pwa';

// { installed, canOffer, iphone }: whether the site runs as an app, whether the browser lets us
// show its "Install" question, and whether this is an iPhone (where it is done by hand).
export default function useInstall() {
  useSyncExternalStore(onInstallChange, installVersion);
  return { installed: isInstalled(), canOffer: canOfferInstall(), iphone: isIphone() };
}
