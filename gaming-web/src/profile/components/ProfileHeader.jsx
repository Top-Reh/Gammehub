import Avatar from '../../Avatar';
import { ShieldIcon } from '../../ui/Icons';

// Banner + avatar + name. `children` renders buttons on the right (e.g. admin actions).
export default function ProfileHeader({ user, children }) {
  return (
    <section className="card overflow-hidden">
      <div
        className="h-28 sm:h-36"
        style={{
          background:
            'radial-gradient(120% 140% at 100% 0%, color-mix(in srgb, var(--color-brand) 28%, transparent) 0%, transparent 55%), linear-gradient(135deg, var(--color-surface-2), var(--color-surface))'
        }}
      />
      <div className="flex flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-end sm:justify-between sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
          <div className="-mt-10 w-fit shrink-0 rounded-2xl bg-surface p-1 sm:-mt-12">
            <Avatar
              src={user.profilePictureUrl}
              name={user.username}
              className="size-20 rounded-xl text-2xl sm:size-24"
            />
          </div>
          <div className="min-w-0 pb-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-2xl font-semibold text-ink">{user.username}</h1>
              {user.isAdmin && (
                <span className="chip border-brand/40 text-brand">
                  <ShieldIcon className="size-3.5" /> Admin
                </span>
              )}
            </div>
            <p className="mt-1 max-w-md text-sm text-muted">{user.bio || 'No bio yet.'}</p>
          </div>
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </section>
  );
}
