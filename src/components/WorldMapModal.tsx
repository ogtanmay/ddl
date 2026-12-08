import { MapPin, Navigation, X } from 'lucide-react';
import { AudioEngine } from '../game/systems/AudioEngine';
import { RelationshipManager } from '../game/systems/RelationshipManager';
import { TimeWeatherSystem } from '../game/systems/TimeWeatherSystem';
import { WorldManager } from '../game/systems/WorldManager';
import { GameState, RegionId } from '../game/types';

interface WorldMapModalProps {
  gameState: GameState;
  onClose: () => void;
}

const REGION_COORDS: Record<RegionId, { x: number; y: number }> = {
  forest_hills: { x: 20, y: 24 },
  royal_palace: { x: 50, y: 18 },
  old_temple: { x: 80, y: 26 },
  aarav_home: { x: 22, y: 50 },
  devgarh_village: { x: 50, y: 50 },
  village_market: { x: 80, y: 52 },
  farmlands: { x: 28, y: 78 },
  riverbank: { x: 72, y: 78 },
};

export function WorldMapModal({ gameState, onClose }: WorldMapModalProps) {
  const period = TimeWeatherSystem.getTimePeriod(gameState.minuteOfDay);
  const outdoorRegions = WorldManager.getAllRegions().filter((r) => !r.isPalaceSubArea);

  const handleTravel = (regionId: RegionId) => {
    AudioEngine.playClick();
    WorldManager.changeZone(regionId);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#2B1E16]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="watercolor-card rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#4A3525]/15">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#2B1E16]">Map of Devgarh Valley</h2>
            <p className="text-xs text-[#6A584A]">
              Select any discovered region to travel · Villager pins reflect {period} schedules
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg hover:bg-[#EAE0CC] text-[#6A584A] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto watercolor-scroll flex flex-col gap-5">
          <div className="relative w-full h-80 sm:h-96 rounded-xl border border-[#4A3525]/20 bg-[#EAE0CC]/75 overflow-hidden">
            {/* Soft Watercolor Valley Terrain Backdrop */}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
              <path d="M0,25 Q30,10 55,20 T100,22 L100,0 L0,0 Z" fill="#A9BF8A" opacity="0.45" />
              <path d="M0,74 Q35,84 68,72 T100,82 L100,100 L0,100 Z" fill="#6D92A6" opacity="0.4" />
              <path d="M22,50 L50,50 L80,52 M50,50 L50,18 M50,50 L28,78 M50,50 L72,78 M20,24 L50,18 L80,26" stroke="#8C5E3C" strokeWidth="0.9" strokeDasharray="2 2" fill="none" opacity="0.6" />
            </svg>

            {outdoorRegions.map((reg) => {
              const pos = REGION_COORDS[reg.id as RegionId];
              if (!pos) return null;
              const isCurrent = gameState.currentZone === reg.id;
              const isDiscovered = gameState.discoveredZones.includes(reg.id);
              const npcsHere = RelationshipManager.getAllNpcs().filter(
                (n) => n.schedule[period].zone === reg.id
              );

              return (
                <button
                  key={reg.id}
                  type="button"
                  disabled={!isDiscovered}
                  onClick={() => handleTravel(reg.id as RegionId)}
                  style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-3 py-2 rounded-xl border text-left transition-transform cursor-pointer ${
                    isCurrent
                      ? 'bg-[#C85A32] text-[#FAF6ED] border-[#FAF6ED] shadow-md scale-105'
                      : isDiscovered
                        ? 'bg-[#F5EFE2]/95 text-[#2B1E16] border-[#4A3525]/25 hover:bg-[#EAE0CC]'
                        : 'bg-[#EAE0CC]/60 text-[#6A584A] border-[#4A3525]/15 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap">
                    {isCurrent ? <Navigation className="w-3.5 h-3.5" /> : <MapPin className="w-3.5 h-3.5" />}
                    <span>{reg.name}</span>
                  </div>
                  <div className="text-[10px] opacity-85 whitespace-nowrap">
                    {isDiscovered ? `${npcsHere.length} villagers here` : 'Undiscovered'}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="text-xs text-[#6A584A] flex flex-wrap items-center justify-between gap-2">
            <span>
              Discovered Regions: {gameState.discoveredZones.length} / {WorldManager.getAllRegions().length}
            </span>
            <span>Tip: Walk north past Forest Hills to reach the 8-room Royal Palace.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
