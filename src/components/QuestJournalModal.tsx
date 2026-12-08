import { CheckCircle2, Circle, X } from 'lucide-react';
import { useState } from 'react';
import { CHAPTER_TITLES, QuestManager } from '../game/systems/QuestManager';
import { GameState, QuestCategory } from '../game/types';

interface QuestJournalModalProps {
  gameState: GameState;
  onClose: () => void;
}

export function QuestJournalModal({ gameState, onClose }: QuestJournalModalProps) {
  const [filter, setFilter] = useState<'All' | QuestCategory>('All');
  const chapterMeta = CHAPTER_TITLES[gameState.chapter] ?? CHAPTER_TITLES[1];

  const allQuests = QuestManager.getAllQuests().filter((q) => {
    if (filter !== 'All' && q.category !== filter) return false;
    return Boolean(gameState.quests[q.id]) || q.category === 'Main';
  });

  return (
    <div className="fixed inset-0 z-40 bg-[#2B1E16]/45 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
      <div className="watercolor-card rounded-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#4A3525]/15">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#2B1E16]">Quest Journal</h2>
            <p className="text-xs text-[#6A584A]">{chapterMeta.title}</p>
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

        <div className="px-6 py-3 bg-[#EAE0CC]/55 border-b border-[#4A3525]/10 flex flex-wrap items-center gap-1.5">
          {(['All', 'Main', 'Side', 'Daily', 'Friendship', 'Hidden'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                filter === cat
                  ? 'bg-[#C85A32] text-[#FAF6ED]'
                  : 'bg-[#F5EFE2] text-[#2B1E16] hover:bg-[#EAE0CC]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="p-6 overflow-y-auto watercolor-scroll flex flex-col gap-4">
          {allQuests.map((q) => {
            const prog = gameState.quests[q.id];
            const isCompleted = prog?.status === 'completed';
            const isLocked = !prog;
            return (
              <div
                key={q.id}
                className={`rounded-xl p-4 border ${
                  isCompleted
                    ? 'bg-[#4E7A58]/10 border-[#4E7A58]/25'
                    : isLocked
                      ? 'bg-[#EAE0CC]/35 border-[#4A3525]/10 opacity-70'
                      : 'bg-[#F5EFE2] border-[#4A3525]/18'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display text-lg font-bold text-[#2B1E16]">{q.title}</h3>
                    <span className="text-xs text-[#6A584A]">· {q.category}</span>
                  </div>
                  <span className="text-xs font-semibold text-[#4E7A58]">
                    {isCompleted ? 'Completed' : isLocked ? `Chapter ${q.chapter}` : 'Active'}
                  </span>
                </div>
                <p className="text-sm text-[#4A3525] mt-1.5 leading-relaxed">{q.description}</p>

                {prog && (
                  <div className="mt-3 flex flex-col gap-1.5">
                    {q.objectives.map((obj) => {
                      const count = prog.counts[obj.id] ?? 0;
                      const done = count >= obj.requiredCount;
                      return (
                        <div key={obj.id} className="flex items-center justify-between text-xs">
                          <span className={`inline-flex items-center gap-2 ${done ? 'text-[#4E7A58] line-through' : 'text-[#2B1E16]'}`}>
                            {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5 text-[#6A584A]" />}
                            {obj.description}
                          </span>
                          <span className="font-mono-tabular text-[#6A584A]">
                            {count}/{obj.requiredCount}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
