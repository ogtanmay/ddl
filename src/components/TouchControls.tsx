import { Backpack, Hand, Zap } from 'lucide-react';
import { useRef, useState } from 'react';
import { ContextPromptPayload, EventBus, GAME_EVENTS } from '../game/EventBus';

interface TouchControlsProps {
  visible: boolean;
  contextPrompt: ContextPromptPayload;
}

export function TouchControls({ visible, contextPrompt }: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [running, setRunning] = useState(false);

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    EventBus.emit('input:virtual', {
      moveX: dx / maxR,
      moveY: dy / maxR,
    });
  };

  const resetStick = () => {
    setKnobOffset({ x: 0, y: 0 });
    EventBus.emit('input:virtual', { moveX: 0, moveY: 0 });
  };

  const toggleRun = () => {
    const next = !running;
    setRunning(next);
    EventBus.emit('input:virtual', { running: next });
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex items-end justify-between p-5 sm:p-7">
      {/* Left Virtual Joystick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pointerType === 'touch') {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
              updateStick(e.clientX, e.clientY);
            }
          }
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-[#F5EFE2]/65 border-2 border-[#4A3525]/30 backdrop-blur-xs flex items-center justify-center touch-none"
      >
        <div
          style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
          className="w-12 h-12 rounded-full bg-[#C85A32]/85 border-2 border-[#FAF6ED] shadow-md transition-transform duration-75"
        />
      </div>

      {/* Right Touch Action Cluster */}
      <div className="pointer-events-auto flex items-end gap-3">
        <button
          type="button"
          onClick={() => EventBus.emit(GAME_EVENTS.OPEN_MODAL, { modal: 'inventory' })}
          className="w-12 h-12 rounded-full bg-[#F5EFE2]/90 border border-[#4A3525]/25 text-[#2B1E16] flex items-center justify-center shadow-md active:scale-95"
          aria-label="Open Bag"
        >
          <Backpack className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={toggleRun}
          className={`w-12 h-12 rounded-full border flex items-center justify-center shadow-md active:scale-95 transition-colors ${
            running
              ? 'bg-[#D99B26] border-[#2B1E16]/30 text-[#FAF6ED]'
              : 'bg-[#F5EFE2]/90 border-[#4A3525]/25 text-[#2B1E16]'
          }`}
          aria-label="Toggle Run"
        >
          <Zap className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => EventBus.emit(GAME_EVENTS.TRIGGER_INTERACT)}
          className={`min-w-16 h-16 px-4 rounded-full border-2 flex flex-col items-center justify-center shadow-lg active:scale-95 transition-colors ${
            contextPrompt.visible
              ? 'bg-[#C85A32] border-[#FAF6ED] text-[#FAF6ED]'
              : 'bg-[#EAE0CC]/85 border-[#4A3525]/30 text-[#6A584A]'
          }`}
          aria-label="Interact"
        >
          <Hand className="w-5 h-5" />
          <span className="text-[10px] font-semibold leading-tight max-w-[84px] truncate">
            {contextPrompt.visible ? contextPrompt.actionType.toUpperCase() : 'ACTION'}
          </span>
        </button>
      </div>
    </div>
  );
}
