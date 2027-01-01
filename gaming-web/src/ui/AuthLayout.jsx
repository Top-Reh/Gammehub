import { Link } from 'react-router-dom';
import AddressCheck from '../safety/AddressCheck';
import { CheckIcon } from './Icons';

const PROMISES = ['Free: nothing to pay, ever', 'We never ask for your game account or its password', 'Passwords are stored scrambled, unreadable even to us'];

// Split layout shared by the log in and sign up pages: an image panel on wide
// screens, and the form centred on its own on small ones. Both show what GamingWeb promises
// and the real address, because fake copies of log in pages are how accounts get stolen.
function AuthLayout({ image, eyebrow, title, subtitle, error, footer, children }) {
  return (
    <div className='container-page grid min-h-[calc(100vh-4rem)] items-stretch gap-8 py-8 lg:grid-cols-2 lg:py-12'>
      <div
        className='relative hidden overflow-hidden rounded-2xl border border-line bg-surface bg-cover bg-center lg:block'
        style={{ backgroundImage: `url('${image}')` }}
        aria-hidden='true'
      >
        <div className='absolute inset-0 bg-gradient-to-t from-bg via-bg/40 to-transparent' />
        <div className='absolute inset-x-0 bottom-0 p-8'>
          <p className='font-display text-2xl font-semibold leading-tight text-ink'>
            Every match. Every stream. One place.
          </p>
          <ul className='mt-4 space-y-2'>
            {PROMISES.map((p) => (
              <li key={p} className='flex items-center gap-2 text-sm text-ink/90'>
                <CheckIcon className='size-4 shrink-0 text-brand' /> {p}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className='flex items-center justify-center'>
        <div className='w-full max-w-md'>
          <p className='text-xs font-semibold uppercase tracking-widest text-brand'>{eyebrow}</p>
          <h1 className='mt-2 font-display text-3xl font-semibold text-ink'>{title}</h1>
          {subtitle && <p className='mt-2 text-sm text-muted'>{subtitle}</p>}

          {error && (
            <p role='alert' className='mt-6 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm text-danger'>
              {error}
            </p>
          )}

          <div className='mt-6'>{children}</div>

          {footer && <p className='mt-6 text-center text-sm text-muted'>{footer}</p>}
          <AddressCheck className='mt-6' />
        </div>
      </div>
    </div>
  );
}

export function AuthLink({ to, children }) {
  return <Link to={to} className='font-medium text-brand hover:underline'>{children}</Link>;
}

export default AuthLayout;
