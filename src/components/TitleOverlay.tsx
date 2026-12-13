interface TitleOverlayProps {
  onStart: () => void;
  discoveredCount: number;
  totalSpeciesCount: number;
}

export function TitleOverlay({
  onStart,
  discoveredCount,
  totalSpeciesCount,
}: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18222B]/45 backdrop-blur-[2px] p-4">
      <div className="storybook-paper max-w-xl w-full rounded-md p-7 text-[#1C252C]">
        <p className="text-xs font-medium tracking-wide text-[#4B5761]">
          Oakhaven Coastal Chronicle · 42 Species · 6 Waters
        </p>

        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight mt-1 text-[#1C252C] text-balance">
          Brine &amp; Bobber
        </h1>

        <p className="mt-3 text-[15px] leading-relaxed text-[#38454F]">
          Cast from cedar piers, kelp reefs, and cliffside lighthouses. Watch the tide turn,
          read every fish directly in the water, and fill your harbor ledger.
        </p>

        <div className="mt-5 pt-4 border-t border-[#1C252C]/20 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <div className="font-semibold text-[#8A4F08]">1. Deep Dive</div>
            <p className="text-xs text-[#4B5761] mt-1 leading-relaxed">
              Fish noses downward with gill bubbles. Hold steady, soft tension to tire it.
            </p>
          </div>
          <div>
            <div className="font-semibold text-[#A32922]">2. Surface Surge</div>
            <p className="text-xs text-[#4B5761] mt-1 leading-relaxed">
              Crimson wake and screaming drag. Release the reel and let the line run!
            </p>
          </div>
          <div>
            <div className="font-semibold text-[#1A666A]">3. Head-Shake / Leap</div>
            <p className="text-xs text-[#4B5761] mt-1 leading-relaxed">
              Golden ring flashes mid-leap. Tap Space or Click right away to Counter-Pull!
            </p>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-[#1C252C]/20 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-[#4B5761] font-mono-num">
            {discoveredCount > 0
              ? `Ledger Progress: ${discoveredCount} / ${totalSpeciesCount} species logged`
              : 'Controls: Hold Click or Space to Cast & Reel · W/Up to Jig Depth'}
          </div>
          <button
            type="button"
            onClick={onStart}
            className="storybook-btn bg-[#1A666A] hover:bg-[#145457] text-[#F6EFE2] font-semibold px-6 py-2.5 rounded text-sm whitespace-nowrap shrink-0 cursor-pointer"
          >
            {discoveredCount > 0 ? 'Return to Pier' : 'Start Fishing'}
          </button>
        </div>
      </div>
    </div>
  );
}
