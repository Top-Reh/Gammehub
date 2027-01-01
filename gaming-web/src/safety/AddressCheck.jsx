import { CheckIcon, LockIcon } from '../ui/Icons';
import { onRealSite, REAL_ADDRESS } from './site';

// "Check the address": under the log in and sign up forms, where fake copies of a site do harm.
export default function AddressCheck({ className = '' }) {
  const real = onRealSite();
  return (
    <div className={`rounded-xl border border-line bg-surface/70 p-4 text-sm ${className}`}>
      <p className="flex items-center gap-2 font-semibold text-ink">
        <LockIcon className="size-4 text-brand" /> Check the address before you type a password
      </p>
      <p className="mt-1.5 break-all font-mono text-sm text-brand">https://{REAL_ADDRESS}</p>
      {real && (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
          <CheckIcon className="size-3.5 text-brand" /> You are on the real GamingWeb.
        </p>
      )}
      <p className="mt-2 text-xs text-muted">
        Make a password just for GamingWeb. Never use your game account's password here: GamingWeb never asks for it.
      </p>
    </div>
  );
}
