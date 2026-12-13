import { useEffect, useRef, useState } from 'react';
import { CatchModal } from './components/CatchModal';
import { HarborDrawer } from './components/HarborDrawer';
import { DrawerTab, HarborHud } from './components/HarborHud';
import { TitleOverlay } from './components/TitleOverlay';
import { SPECIES_CATALOG } from './game/data/species-catalog';
import { FishingEngine } from './game/engine/fishing-engine';
import { EngineHudSnapshot } from './game/types';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<FishingEngine | null>(null);

  const [snapshot, setSnapshot] = useState<EngineHudSnapshot | null>(null);
  const [showTitle, setShowTitle] = useState(true);
  const [drawerTab, setDrawerTab] = useState<DrawerTab | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new FishingEngine(canvas, (snap) => {
      setSnapshot(snap);
    });
    engineRef.current = engine;
    engine.start();

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Block canvas fishing clicks whenever Title, Drawer, or Catch Modal is open
  useEffect(() => {
    const blocked = showTitle || drawerTab !== null || snapshot?.phase === 'CATCH_MODAL';
    engineRef.current?.setUiBlocked(blocked);
  }, [showTitle, drawerTab, snapshot?.phase]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#18222B]">
      {/* Full-bleed Storybook Hand-Inked Coastal Canvas */}
      <canvas
        ref={canvasRef}
        className="block w-full h-full cursor-crosshair touch-none"
      />

      {/* Active HUD */}
      {snapshot && !showTitle && (
        <HarborHud
          snapshot={snapshot}
          onOpenDrawer={(tab) => setDrawerTab(tab)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onWaitTide={() => engineRef.current?.waitForNextTide()}
          onEquipBait={(baitId) => engineRef.current?.equipBait(baitId)}
          onRetrieveLine={() => engineRef.current?.retrieveLineEarly()}
        />
      )}

      {/* Title Screen floating over live animated Driftwood Pier */}
      {showTitle && snapshot && (
        <TitleOverlay
          onStart={() => {
            engineRef.current?.unlockAudio();
            setShowTitle(false);
          }}
          discoveredCount={Object.keys(snapshot.ledger.journal).length}
          totalSpeciesCount={SPECIES_CATALOG.length}
        />
      )}

      {/* Illustrated Catch Specimen Card */}
      {snapshot && snapshot.phase === 'CATCH_MODAL' && snapshot.lastCatch && (
        <CatchModal
          record={snapshot.lastCatch}
          currentReleaseStreak={snapshot.ledger.releaseStreak}
          onSell={() => engineRef.current?.resolveCatchDecision('sell')}
          onRelease={() => engineRef.current?.resolveCatchDecision('release')}
        />
      )}

      {/* Harbor Ledger Drawer (Spots / Tackle Shop / Bounties / 42-Species Journal) */}
      {snapshot && drawerTab && (
        <HarborDrawer
          activeTab={drawerTab}
          ledger={snapshot.ledger}
          onChangeTab={(tab) => setDrawerTab(tab)}
          onClose={() => setDrawerTab(null)}
          onSelectSpot={(spotId) => engineRef.current?.selectSpot(spotId)}
          onBuyOrEquipRod={(rodId) => engineRef.current?.buyOrEquipRod(rodId)}
          onBuyOrEquipReel={(reelId) => engineRef.current?.buyOrEquipReel(reelId)}
          onBuyBaitPack={(baitId) => engineRef.current?.buyBaitPack(baitId)}
          onEquipBait={(baitId) => engineRef.current?.equipBait(baitId)}
        />
      )}
    </main>
  );
}
