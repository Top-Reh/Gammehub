export default function Tabs({ tabs, active, onChange, accent = '#FF4F1F' }) {
  return (
    <div className="mx-6 mt-6 flex gap-6 border-b border-[#1F2530]">
      {tabs.map((tab) => {
        const isActive = tab === active;
        return (
          <button
            key={tab}
            onClick={() => onChange(tab)}
            className={`relative pb-3 font-[Chakra_Petch] text-sm uppercase tracking-wider transition-colors ${
              isActive ? 'text-[#E8ECF1]' : 'text-[#6B7480] hover:text-[#9aa3af]'
            }`}
          >
            {tab}
            {isActive && (
              <span
                className="absolute -bottom-[1px] left-0 h-[3px] w-full"
                style={{
                  background: accent,
                  clipPath: 'polygon(0 0, 92% 0, 100% 100%, 8% 100%)',
                }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
