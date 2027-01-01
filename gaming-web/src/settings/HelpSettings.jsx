import { Link } from 'react-router-dom';
import { CONTACT } from '../legal/LegalPage';
import ReportButton from '../safety/ReportButton';
import { ChevronRightIcon, ExternalIcon, FlagIcon, HelpIcon, InfoIcon, LockIcon, ShieldIcon } from '../ui/Icons';
import { SettingsBox } from './SettingsCard';

const Row = ({ to, href, icon, title, about }) => {
  const Icon = icon;
  const inner = (
    <>
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand/15 text-brand"><Icon className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-ink">{title}</span>
        <span className="block text-xs text-muted">{about}</span>
      </span>
      {href ? <ExternalIcon className="size-4 text-subtle" /> : <ChevronRightIcon className="size-4 text-subtle" />}
    </>
  );
  const className = 'flex items-center gap-3 rounded-lg px-2 py-3 transition hover:bg-surface-2';
  return (
    <li>
      {href ? <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{inner}</a> : <Link to={to} className={className}>{inner}</Link>}
    </li>
  );
};

// Settings > Help & safety
export default function HelpSettings() {
  return (
    <>
      <SettingsBox title="Help and safety">
        <ul className="-mx-2">
          <Row to="/safety" icon={ShieldIcon} title="Safety center" about="How we keep you safe, and how to spot a scam" />
          <Row to="/about" icon={InfoIcon} title="About GamingWeb" about="Who makes it, where results and streams come from" />
          <Row to="/privacy" icon={LockIcon} title="Privacy" about="What we keep about you, in plain words" />
          <Row to="/terms" icon={HelpIcon} title="Terms of use" about="The rules of the community" />
          <Row href={CONTACT} icon={HelpIcon} title="Ask a question" about="On the project's GitHub page" />
        </ul>
      </SettingsBox>
      <SettingsBox
        title="Something wrong?"
        about="A wrong score, a broken link, or something that doesn't work: tell the GamingWeb team. To report a comment or a profile, use the flag next to it."
      >
        <ReportButton kind="problem" label="Report a problem" icon className="btn btn-primary" />
        <p className="mt-3 flex items-center gap-2 text-xs text-muted"><FlagIcon className="size-3.5" /> Only the GamingWeb team sees reports.</p>
      </SettingsBox>
    </>
  );
}
