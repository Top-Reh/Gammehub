import Avatar from '../../Avatar';

export default function ProfileHeader({ user, accent = '#FF4F1F' }) {
  return (
    <div className="relative">
      {/* broadcast strip banner */}
      <div
        className="h-28 w-full"
        style={{
          background: `linear-gradient(110deg, #0B0E14 0%, #141A24 55%, ${accent}22 100%)`,
        }}
      />
      <div
        className="absolute left-6 top-6 h-1 w-20"
        style={{ background: accent, clipPath: 'polygon(0 0, 100% 0, 85% 100%, 0% 100%)' }}
      />

      <div className="flex items-end gap-4 px-6 -mt-10">
        <Avatar
          src={user.profilePictureUrl}
          name={user.username}
          className="h-20 w-20 rounded-md border-4 border-[#0B0E14] bg-[#141A24] text-2xl"
        />
        <div className="pb-2">
          <div className="flex items-center gap-2">
            <h1 className="font-[Chakra_Petch] text-xl font-semibold text-[#E8ECF1] tracking-wide">
              {user.username}
            </h1>
            {user.verified && (
              <span
                className="rounded-sm px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider text-[#0B0E14]"
                style={{ background: accent }}
              >
                Admin
              </span>
            )}
          </div>
          <p className="mt-1 max-w-md text-sm text-[#6B7480]">{user.bio}</p>
        </div>
      </div>
    </div>
  );
}
