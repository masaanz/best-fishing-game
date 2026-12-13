import { useEffect } from 'react';
import { SPOT_BY_ID } from '../game/data/coastal-spots';
import { getSpeciesById } from '../game/data/species-catalog';
import { CaughtFishRecord } from '../game/types';
import { FishSpecimenCanvas } from './FishSpecimenCanvas';

interface CatchModalProps {
  record: CaughtFishRecord;
  currentReleaseStreak: number;
  onSell: () => void;
  onRelease: () => void;
}

export function CatchModal({
  record,
  currentReleaseStreak,
  onSell,
  onRelease,
}: CatchModalProps) {
  const species = getSpeciesById(record.speciesId);
  const spot = SPOT_BY_ID[record.spotId];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        onSell();
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        onRelease();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSell, onRelease]);

  if (!species) return null;

  const starsText = '★'.repeat(record.starRating) + '☆'.repeat(3 - record.starRating);
  const nextStreakPct = Math.min(3, currentReleaseStreak + 1) * 15;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18222B]/55 backdrop-blur-[2px] p-4">
      <div className="storybook-paper max-w-md w-full rounded-md p-6 text-[#1C252C]">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs font-semibold text-[#9A5512]">
            {record.isNewSpecies
              ? 'New Ledger Discovery'
              : record.isNewRecordWeight
              ? 'New Personal Weight Record'
              : 'Harbor Catch Logged'}
          </span>
          <span className="text-xs font-semibold text-[#4B5761]">
            {record.rarity} · {spot?.name}
          </span>
        </div>

        <div className="flex items-baseline justify-between gap-2 mt-1">
          <h2 className="font-display text-3xl font-bold text-[#1C252C]">
            {species.name}
          </h2>
          <span
            className="text-base tracking-wider text-[#B4691E] font-semibold shrink-0"
            aria-label={`${record.starRating} out of 3 stars`}
          >
            {starsText}
          </span>
        </div>
        <p className="text-xs italic text-[#4B5761]">{species.latinName}</p>

        {/* High-DPI Hand-Inked Specimen Showcase with Brass Ruler ("Weight You Can See") */}
        <div className="mt-4 bg-[#EFE5D1] border border-[#1C252C]/40 rounded p-2">
          <FishSpecimenCanvas
            species={species}
            weightKg={record.weightKg}
            width={360}
            height={160}
            showRuler
          />
        </div>

        {/* Weight & Value Summary */}
        <div className="mt-4 grid grid-cols-3 gap-3 text-center py-3 border-y border-[#1C252C]/20">
          <div>
            <div className="text-[11px] text-[#4B5761]">Weight</div>
            <div className="font-mono-num text-lg font-bold text-[#1C252C]">
              {record.weightKg.toFixed(2)} kg
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#4B5761]">Specimen Grade</div>
            <div className="font-mono-num text-lg font-bold text-[#1A666A]">
              {record.starRating === 3 ? 'Trophy' : record.starRating === 2 ? 'Prime' : 'Young'}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#4B5761]">Market Value</div>
            <div className="font-mono-num text-lg font-bold text-[#9A5512]">
              +{record.valueCoins}
            </div>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[#38454F]">{species.lore}</p>

        {(record.perfectStrike || record.counterPullsLanded > 0) && (
          <div className="mt-2 text-xs font-medium text-[#1A666A]">
            {[
              record.perfectStrike ? 'Perfect Strike (+15%)' : null,
              record.counterPullsLanded > 0
                ? `${record.counterPullsLanded} Counter-Pull${record.counterPullsLanded > 1 ? 's' : ''} (+${record.counterPullsLanded * 8}%)`
                : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </div>
        )}

        {/* Meaningful Keep & Sell vs Release Conservation Choice */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onSell}
            className="storybook-btn bg-[#1A666A] hover:bg-[#135256] text-[#F6EFE2] font-semibold py-2.5 px-3 rounded text-xs cursor-pointer whitespace-nowrap"
          >
            Sell · +{record.valueCoins}c (Space)
          </button>
          <button
            type="button"
            onClick={onRelease}
            className="storybook-btn bg-[#F6EFE2] hover:bg-[#EBE0CC] text-[#1C252C] font-semibold py-2.5 px-3 rounded text-xs cursor-pointer whitespace-nowrap"
            title="Release back into the tide for a conservation stipend and +15% rare sightings on upcoming casts"
          >
            Release · +{record.releaseStipendCoins}c · Luck +{nextStreakPct}% (E)
          </button>
        </div>
      </div>
    </div>
  );
}
