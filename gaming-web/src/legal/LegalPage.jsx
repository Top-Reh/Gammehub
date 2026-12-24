import { Link } from 'react-router-dom';

// Where people can ask questions. Public, and not anyone's personal email.
export const CONTACT = 'https://github.com/Top-Reh/Gammehub/issues';

// A plain page of numbered sections: [{ title, body: [paragraph or list, ...] }].
export default function LegalPage({ kicker, title, updated, intro, sections, other }) {
  return (
    <div className="container-page py-8 sm:py-10">
      <article className="mx-auto max-w-3xl">
        <p className="text-sm font-medium text-brand">{kicker}</p>
        <h1 className="mt-1 font-display text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-subtle">Last updated {updated}</p>
        <p className="mt-6 text-lg text-muted">{intro}</p>
        {sections.map(({ title: heading, body }, i) => (
          <section key={heading} className="mt-9">
            <h2 className="font-display text-xl font-semibold">{i + 1}. {heading}</h2>
            <div className="mt-3 space-y-3 leading-relaxed text-muted">
              {body.map((part, j) =>
                Array.isArray(part) ? (
                  <ul key={j} className="list-disc space-y-1.5 pl-5 marker:text-brand">
                    {part.map((item, k) => <li key={k}>{item}</li>)}
                  </ul>
                ) : (
                  <p key={j}>{part}</p>
                )
              )}
            </div>
          </section>
        ))}
        <p className="mt-10 border-t border-line pt-6 text-sm text-muted">
          Questions? Ask on <a href={CONTACT} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">the project's GitHub page</a>. See also the <Link to={other.path} className="text-brand hover:underline">{other.label}</Link>.
        </p>
      </article>
    </div>
  );
}
