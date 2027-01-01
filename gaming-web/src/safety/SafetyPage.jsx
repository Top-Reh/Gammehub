import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { CheckIcon, FlagIcon, GlobeIcon, KeyIcon, LockIcon, MoneyIcon, PlayIcon, ShieldIcon, WarningIcon } from '../ui/Icons';
import VerifiedTick from '../ui/VerifiedTick';
import { VERIFIED_LABEL } from '../ui/verified';
import AddressCheck from './AddressCheck';
import ReportButton from './ReportButton';

const PROMISES = [
  [MoneyIcon, 'Free, always', 'No payments, no top-ups, no subscriptions. GamingWeb never asks you for money.'],
  [KeyIcon, 'We never ask for your game account', 'Nobody from GamingWeb will ask for your game login, its password, or a code sent to your phone or email.'],
  [WarningIcon, 'No giveaways', 'GamingWeb does not give away diamonds, skins, coins or prizes. A message that says so in our name is a scam.'],
  [PlayIcon, 'Official links first', 'Stream, replay and highlight links go to the official channels on YouTube and Twitch, and each link shows the site it opens.'],
  [LockIcon, 'Your password stays secret', 'Passwords are stored scrambled, so nobody can read them, not even us. The site always uses a secure (https) connection.'],
  [ShieldIcon, 'No ads, no trackers', 'There are no ads and no tracking cookies, and we never sell your data.']
];

const RED_FLAGS = [
  'Free diamonds, free skins, or top-ups at a huge discount',
  '"Log in with your game account to claim your reward"',
  'A link that looks like a site you know, but is spelled a little differently',
  'Someone asking for a code that was sent to your phone or email',
  'Hurry: "only 5 minutes left", "your account will be banned"',
  'A message from "GamingWeb staff", "Moonton" or "Riot" asking for your details'
];

const Section = ({ id, title, children }) => (
  <section aria-labelledby={id} className="mt-12">
    <h2 id={id} className="font-display text-2xl font-semibold">{title}</h2>
    <div className="mt-4">{children}</div>
  </section>
);

// /safety — how GamingWeb keeps people safe, how to spot scams, and what to do when something is wrong.
export default function SafetyPage() {
  const { user } = useAuth();
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="mx-auto max-w-4xl">
        <header className="relative overflow-hidden rounded-3xl border border-line bg-surface p-6 sm:p-10">
          <div className="pointer-events-none absolute -right-20 -top-24 size-80 rounded-full bg-brand/10 blur-3xl" />
          <span className="relative grid size-14 place-items-center rounded-2xl bg-brand/15 text-brand">
            <ShieldIcon className="size-8" />
          </span>
          <h1 className="relative mt-5 font-display text-3xl font-bold sm:text-4xl">Safety center</h1>
          <p className="relative mt-3 max-w-2xl text-lg text-muted">
            GamingWeb is a free fan site for esports. Here is how we keep you safe, how to spot a scam, and what to do if something feels wrong.
          </p>
        </header>

        <Section id="promises" title="Our promises">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {PROMISES.map(([icon, title, text]) => {
              const Icon = icon;
              return (
                <li key={title} className="card p-5">
                  <Icon className="size-6 text-brand" />
                  <p className="mt-3 font-semibold text-ink">{title}</p>
                  <p className="mt-1 text-sm text-muted">{text}</p>
                </li>
              );
            })}
          </ul>
        </Section>

        <Section id="scams" title="How to spot a scam">
          <div className="card border-danger/30 p-5 sm:p-6">
            <p className="flex items-center gap-2 font-semibold text-danger"><WarningIcon className="size-5" /> Stop if you see any of these</p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {RED_FLAGS.map((flag) => (
                <li key={flag} className="flex items-start gap-2 text-sm text-ink/90">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-danger" /> {flag}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-muted">
              Real prizes and top-ups only come from inside the game or the game maker's official website. Never from a comment, a message or a stranger's link.
            </p>
          </div>
        </Section>

        <Section id="real" title="Make sure it's really GamingWeb">
          <div className="grid gap-3 md:grid-cols-2">
            <AddressCheck />
            <div className="rounded-xl border border-line bg-surface/70 p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold text-ink">
                <VerifiedTick className="size-4" /> The verified tick
              </p>
              <p className="mt-1.5 text-muted">
                {VERIFIED_LABEL}. Posts with the tick come from the games' pages on GamingWeb. Anyone else using a game's name is not us.
              </p>
              <p className="mt-2 text-xs text-muted">GamingWeb is a fan site: it is not run by Moonton, Riot Games or any team.</p>
            </div>
            <div className="rounded-xl border border-line bg-surface/70 p-4 text-sm md:col-span-2">
              <p className="flex items-center gap-2 font-semibold text-ink"><GlobeIcon className="size-4 text-brand" /> Emails from us</p>
              <p className="mt-1.5 text-muted">
                We only send an email when you ask to reset your password. That email has a link back to this site, and it never asks for your password.
              </p>
            </div>
          </div>
        </Section>

        <Section id="help" title="If something feels wrong">
          <ol className="space-y-3">
            {[
              [FlagIcon, 'Report it', <>Use the flag next to any comment or on a profile. Only the GamingWeb team sees reports.</>],
              [KeyIcon, 'Change your password', <>In <Link to="/settings/security" className="text-brand hover:underline">Settings &gt; Security</Link>, then press "Log out other devices". You can also see your recent sign-ins there.</>],
              [ShieldIcon, 'Gave a game password to someone?', <>Change it right away in the game, or on the game maker's official website, and turn on two-step verification there if it has one.</>]
            ].map(([icon, title, text]) => {
              const Icon = icon;
              return (
                <li key={title} className="card flex gap-4 p-5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/15 text-brand"><Icon className="size-5" /></span>
                  <span>
                    <span className="block font-semibold text-ink">{title}</span>
                    <span className="mt-0.5 block text-sm text-muted">{text}</span>
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <ReportButton kind="problem" label="Report a problem" icon className="btn btn-primary" />
            {!user && <span className="text-sm text-muted">You need to log in to send a report.</span>}
            <Link to="/about" className="btn btn-ghost">Who runs GamingWeb</Link>
          </div>
        </Section>

        <p className="mt-12 flex items-start gap-2 border-t border-line pt-6 text-sm text-muted">
          <CheckIcon className="mt-0.5 size-4 shrink-0 text-brand" />
          <span>
            Read the full <Link to="/privacy" className="text-brand hover:underline">privacy page</Link> and <Link to="/terms" className="text-brand hover:underline">terms of use</Link>: they are short, and in plain words.
          </span>
        </p>
      </div>
    </div>
  );
}
