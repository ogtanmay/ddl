import { Heart, MapPin, X } from 'lucide-react';
import { getNpcPortraitUrl } from '../game/art/WatercolorRenderer';
import { RelationshipManager } from '../game/systems/RelationshipManager';
import { TimeWeatherSystem } from '../game/systems/TimeWeatherSystem';
import { WorldManager } from '../game/systems/WorldManager';
import { GameState } from '../game/types';

interface RelationshipsModalProps {
  gameState: GameState;
  onClose: () => void;
}

export function RelationshipsModal({ gameState, onClose }: RelationshipsModalProps) {
  const period = TimeWeatherSystem.getTimePeriod(gameState.minuteOfDay);
  const npcs = RelationshipManager.getAllNpcs();

  return (
    <div className="fixed inset-0 z-40 bg-[#2B1E16]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="watercolor-card rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#4A3525]/15">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#2B1E16]">
              Villagers of Devgarh ({npcs.length})
            </h2>
            <p className="text-xs text-[#6A584A]">
              Live {period} schedule locations & personal friendships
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

        <div className="p-6 overflow-y-auto watercolor-scroll grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {npcs.map((npc) => {
            const score = RelationshipManager.getFriendship(gameState, npc.id);
            const hearts = RelationshipManager.getHearts(score);
            const tier = RelationshipManager.getTierLabel(score);
            const sched = npc.schedule[period];
            const zoneName = WorldManager.getRegion(sched.zone).name;

            return (
              <div
                key={npc.id}
                className="rounded-xl bg-[#F5EFE2] border border-[#4A3525]/15 p-3.5 flex gap-3.5 items-start"
              >
                <img
                  src={getNpcPortraitUrl(npc.id)}
                  alt={npc.name}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-xl object-cover border border-[#4A3525]/20 shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-[#2B1E16] truncate">
                      {npc.name}
                    </h3>
                    <span className="inline-flex items-center gap-0.5 shrink-0">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Heart
                          key={i}
                          className={`w-3 h-3 ${i < hearts ? 'fill-[#C85A32] text-[#C85A32]' : 'text-[#6A584A]/35'}`}
                        />
                      ))}
                    </span>
                  </div>
                  <p className="text-xs text-[#6A584A]">
                    {npc.role} · {tier} ({score}/100)
                  </p>
                  <p className="text-xs text-[#2B1E16]/85 line-clamp-2">{npc.personality}</p>
                  <p className="text-[11px] text-[#4E7A58] inline-flex items-center gap-1 pt-0.5">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span className="truncate">
                      {zoneName}: {sched.activity}
                    </span>
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
