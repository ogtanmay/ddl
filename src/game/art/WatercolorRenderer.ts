import Phaser from 'phaser';
import npcsData from '../../data/npcs.json';
import { NpcAppearance, NpcDef } from '../types';

const NPCS: NpcDef[] = npcsData as NpcDef[];

const AARAV_APPEARANCE: NpcAppearance = {
  skin: '#CF936D',
  hair: '#1B1411',
  top: '#F3EBDC',
  bottom: '#7A634E',
  accent: '#9E5834', // leather satchel strap
  style: 'kurta',
  headwear: 'none',
};

const FRAME_W = 64;
const FRAME_H = 80;
const SHEET_COLS = 4;
const SHEET_ROWS = 13;

const portraitCache: Record<string, string> = {};

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function drawWatercolorWash(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: string,
  alpha = 0.35
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCharacterFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  app: NpcAppearance,
  dir: 'down' | 'up' | 'left' | 'right',
  pose: 'idle' | 'walk' | 'run' | 'talk' | 'interact' | 'farm' | 'cook' | 'sit',
  step: number,
  isAarav: boolean
): void {
  ctx.save();
  ctx.translate(ox + FRAME_W / 2, oy + FRAME_H - 12);

  const ink = '#2B1E16';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Bob & lean
  const bob =
    pose === 'walk'
      ? Math.abs(Math.sin((step / 4) * Math.PI * 2)) * -2.8
      : pose === 'run'
        ? Math.abs(Math.sin((step / 4) * Math.PI * 2)) * -4.2
        : pose === 'idle'
          ? (step % 2 === 1 ? -0.8 : 0)
          : pose === 'sit'
            ? 8
            : 0;

  const legSwing =
    pose === 'walk'
      ? Math.sin((step / 4) * Math.PI * 2) * 5.5
      : pose === 'run'
        ? Math.sin((step / 4) * Math.PI * 2) * 9.5
        : 0;

  const armSwing =
    pose === 'walk'
      ? -Math.sin((step / 4) * Math.PI * 2) * 4.5
      : pose === 'run'
        ? -Math.sin((step / 4) * Math.PI * 2) * 8.5
        : pose === 'talk'
          ? (step % 2 === 0 ? -5 : -9)
          : pose === 'interact'
            ? -8
            : pose === 'farm'
              ? (step % 2 === 0 ? -4 : 6)
              : pose === 'cook'
                ? (step % 2 === 0 ? -5 : 4)
                : 0;

  const facingSign = dir === 'left' ? -1 : 1;
  const sideView = dir === 'left' || dir === 'right';

  // Legs / Lower Garment
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  if (pose === 'sit') {
    ctx.fillStyle = app.bottom;
    ctx.beginPath();
    ctx.roundRect(-10, -14, 20, 10, 4);
    ctx.fill();
    ctx.stroke();
    // feet tucked
    ctx.fillStyle = '#593825';
    ctx.beginPath();
    ctx.ellipse(-6, -3, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.ellipse(6, -3, 4, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (app.style === 'sari' || app.style === 'dhoti') {
    ctx.fillStyle = app.bottom;
    ctx.beginPath();
    ctx.moveTo(-9, -22 + bob);
    ctx.lineTo(9, -22 + bob);
    ctx.lineTo(10 + legSwing * 0.25, -2);
    ctx.lineTo(-10 - legSwing * 0.25, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    // Two legs with stride
    const lx = sideView ? -2 + legSwing * 0.6 : -5;
    const rx = sideView ? 2 - legSwing * 0.6 : 5;
    const ly = sideView ? -2 : -2 + legSwing * 0.35;
    const ry = sideView ? -2 : -2 - legSwing * 0.35;

    ctx.fillStyle = app.bottom;
    ctx.beginPath();
    ctx.roundRect(lx - 3.5, -22 + bob, 7, 20 + (ly + 2) * 0.25, 3);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(rx - 3.5, -22 + bob, 7, 20 + (ry + 2) * 0.25, 3);
    ctx.fill();
    ctx.stroke();

    // Sandals
    ctx.fillStyle = '#5E3D27';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 1, 4, 2, 0, 0, Math.PI * 2);
    ctx.ellipse(rx, ry + 1, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Torso (Kurta / Sari / Vest)
  ctx.save();
  ctx.translate(0, bob);
  if (pose === 'farm') ctx.rotate(0.14 * facingSign);

  ctx.fillStyle = app.top;
  ctx.beginPath();
  ctx.roundRect(sideView ? -8 : -10, -43, sideView ? 16 : 20, 23, 6);
  ctx.fill();
  ctx.stroke();

  // Watercolor shading fold on torso
  drawWatercolorWash(ctx, 2 * facingSign, -31, 6, 8, app.accent, 0.22);

  // Vest or Sari Pallu or Aarav's leather satchel strap
  if (app.style === 'vest') {
    ctx.fillStyle = app.accent;
    ctx.beginPath();
    ctx.roundRect(sideView ? -7 : -9, -43, sideView ? 14 : 18, 17, 4);
    ctx.fill();
    ctx.stroke();
  } else if (app.style === 'sari') {
    ctx.strokeStyle = app.accent;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(-8, -42);
    ctx.lineTo(8, -22);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.6;
  }

  if (isAarav) {
    // Signature leather satchel strap + pouch
    ctx.strokeStyle = '#7D4224';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-7, -42);
    ctx.lineTo(8, -24);
    ctx.stroke();
    ctx.fillStyle = '#9E5834';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(5, -26, 7, 8, 2);
    ctx.fill();
    ctx.stroke();
  }

  // Arms
  ctx.fillStyle = app.top;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.5;
  if (sideView) {
    ctx.save();
    ctx.translate(2 * facingSign, -39);
    ctx.rotate((armSwing * 0.06) * facingSign);
    ctx.beginPath();
    ctx.roundRect(-3, 0, 6, 15, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = app.skin;
    ctx.beginPath();
    ctx.arc(0, 16, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else {
    // Left arm
    ctx.save();
    ctx.translate(-11, -39);
    ctx.rotate(armSwing * 0.05);
    ctx.beginPath();
    ctx.roundRect(-2.5, 0, 5.5, 14, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = app.skin;
    ctx.beginPath();
    ctx.arc(0, 15, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Right arm (holds brush/ladle/trowel in action poses!)
    ctx.save();
    ctx.translate(11, -39);
    ctx.rotate(-armSwing * 0.06);
    ctx.beginPath();
    ctx.roundRect(-2.5, 0, 5.5, 14, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = app.skin;
    ctx.beginPath();
    ctx.arc(0, 15, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (pose === 'farm' || pose === 'cook') {
      ctx.strokeStyle = '#6B4628';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 15);
      ctx.lineTo(5, 23);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Head
  const headX = sideView ? 1 * facingSign : 0;
  const headY = -54;
  ctx.fillStyle = app.skin;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(headX, headY, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Warm cheek blush
  if (dir !== 'up') {
    drawWatercolorWash(ctx, headX + (sideView ? 4 * facingSign : -4.5), headY + 2.5, 2.5, 1.5, '#D46A52', 0.35);
    if (!sideView) {
      drawWatercolorWash(ctx, headX + 4.5, headY + 2.5, 2.5, 1.5, '#D46A52', 0.35);
    }
  }

  // Hair & Headwear
  ctx.fillStyle = app.hair;
  if (dir === 'up') {
    ctx.beginPath();
    ctx.arc(headX, headY - 1, 10.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(headX, headY - 2, 10.8, Math.PI * 0.92, Math.PI * 2.08);
    ctx.fill();
    ctx.stroke();
    if (app.style === 'sari' || app.style === 'salwar') {
      // Hair bun or braid
      ctx.beginPath();
      ctx.arc(headX + (sideView ? -8 * facingSign : 7), headY + 5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  if (app.headwear === 'turban') {
    ctx.fillStyle = app.accent;
    ctx.beginPath();
    ctx.ellipse(headX, headY - 9, 12, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (app.headwear === 'scarf') {
    ctx.fillStyle = app.accent;
    ctx.beginPath();
    ctx.roundRect(headX - 10, headY - 11, 20, 6, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Face details
  if (dir !== 'up') {
    ctx.fillStyle = ink;
    if (sideView) {
      ctx.beginPath();
      ctx.arc(headX + 5 * facingSign, headY - 0.5, 1.3, 0, Math.PI * 2);
      ctx.fill();
      if (app.headwear === 'moustache') {
        ctx.strokeStyle = app.hair;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(headX + 2 * facingSign, headY + 3.5);
        ctx.lineTo(headX + 7 * facingSign, headY + 4);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.arc(-3.5, headY - 0.5, 1.3, 0, Math.PI * 2);
      ctx.arc(3.5, headY - 0.5, 1.3, 0, Math.PI * 2);
      ctx.fill();

      if (app.headwear === 'glasses') {
        ctx.strokeStyle = '#594230';
        ctx.lineWidth = 1.1;
        ctx.strokeRect(-6.5, headY - 3, 5.5, 4.2);
        ctx.strokeRect(1, headY - 3, 5.5, 4.2);
      }
      if (app.headwear === 'bindi') {
        ctx.fillStyle = '#C83E32';
        ctx.beginPath();
        ctx.arc(0, headY - 4, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (app.headwear === 'moustache') {
        ctx.strokeStyle = app.hair;
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.moveTo(-4, headY + 3.5);
        ctx.quadraticCurveTo(0, headY + 2, 4, headY + 3.5);
        ctx.stroke();
      }

      // Gentle smile / talk mouth
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      if (pose === 'talk' && step % 2 === 1) {
        ctx.ellipse(0, headY + 5, 2.2, 1.6, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(0, headY + 3.5, 2.4, 0.15 * Math.PI, 0.85 * Math.PI);
      }
      ctx.stroke();
    }
  }

  ctx.restore();
  ctx.restore();
}

function buildCharacterCanvas(app: NpcAppearance, isAarav: boolean): HTMLCanvasElement {
  const canvas = createCanvas(FRAME_W * SHEET_COLS, FRAME_H * SHEET_ROWS);
  const ctx = canvas.getContext('2d')!;

  const drawRow = (
    row: number,
    dir: 'down' | 'up' | 'left' | 'right',
    pose: 'idle' | 'walk' | 'run',
    frames = 4
  ) => {
    for (let col = 0; col < frames; col++) {
      drawCharacterFrame(ctx, col * FRAME_W, row * FRAME_H, app, dir, pose, col, isAarav);
    }
  };

  // Row 0: idle down (0..1), idle up (2..3)
  drawCharacterFrame(ctx, 0 * FRAME_W, 0, app, 'down', 'idle', 0, isAarav);
  drawCharacterFrame(ctx, 1 * FRAME_W, 0, app, 'down', 'idle', 1, isAarav);
  drawCharacterFrame(ctx, 2 * FRAME_W, 0, app, 'up', 'idle', 0, isAarav);
  drawCharacterFrame(ctx, 3 * FRAME_W, 0, app, 'up', 'idle', 1, isAarav);

  // Row 1: idle left (0..1), idle right (2..3)
  drawCharacterFrame(ctx, 0 * FRAME_W, 1 * FRAME_H, app, 'left', 'idle', 0, isAarav);
  drawCharacterFrame(ctx, 1 * FRAME_W, 1 * FRAME_H, app, 'left', 'idle', 1, isAarav);
  drawCharacterFrame(ctx, 2 * FRAME_W, 1 * FRAME_H, app, 'right', 'idle', 0, isAarav);
  drawCharacterFrame(ctx, 3 * FRAME_W, 1 * FRAME_H, app, 'right', 'idle', 1, isAarav);

  // Rows 2..5: walk 4 dirs
  drawRow(2, 'down', 'walk');
  drawRow(3, 'up', 'walk');
  drawRow(4, 'left', 'walk');
  drawRow(5, 'right', 'walk');

  // Rows 6..9: run 4 dirs
  drawRow(6, 'down', 'run');
  drawRow(7, 'up', 'run');
  drawRow(8, 'left', 'run');
  drawRow(9, 'right', 'run');

  // Row 10: talk (0..1), interact (2..3)
  drawCharacterFrame(ctx, 0 * FRAME_W, 10 * FRAME_H, app, 'down', 'talk', 0, isAarav);
  drawCharacterFrame(ctx, 1 * FRAME_W, 10 * FRAME_H, app, 'down', 'talk', 1, isAarav);
  drawCharacterFrame(ctx, 2 * FRAME_W, 10 * FRAME_H, app, 'down', 'interact', 0, isAarav);
  drawCharacterFrame(ctx, 3 * FRAME_W, 10 * FRAME_H, app, 'down', 'interact', 1, isAarav);

  // Row 11: farm (0..1), cook (2..3)
  drawCharacterFrame(ctx, 0 * FRAME_W, 11 * FRAME_H, app, 'down', 'farm', 0, isAarav);
  drawCharacterFrame(ctx, 1 * FRAME_W, 11 * FRAME_H, app, 'down', 'farm', 1, isAarav);
  drawCharacterFrame(ctx, 2 * FRAME_W, 11 * FRAME_H, app, 'down', 'cook', 0, isAarav);
  drawCharacterFrame(ctx, 3 * FRAME_W, 11 * FRAME_H, app, 'down', 'cook', 1, isAarav);

  // Row 12: sit (0..1)
  drawCharacterFrame(ctx, 0 * FRAME_W, 12 * FRAME_H, app, 'down', 'sit', 0, isAarav);
  drawCharacterFrame(ctx, 1 * FRAME_W, 12 * FRAME_H, app, 'down', 'sit', 1, isAarav);

  return canvas;
}

function registerSheetAnimations(scene: Phaser.Scene, key: string): void {
  const anims = scene.anims;
  const def = (name: string, frames: number[], frameRate: number, repeat = -1) => {
    if (anims.exists(name)) return;
    anims.create({
      key: name,
      frames: anims.generateFrameNumbers(key, { frames }),
      frameRate,
      repeat,
    });
  };

  def(`${key}_idle_down`, [0, 1], 3);
  def(`${key}_idle_up`, [2, 3], 3);
  def(`${key}_idle_left`, [4, 5], 3);
  def(`${key}_idle_right`, [6, 7], 3);

  def(`${key}_walk_down`, [8, 9, 10, 11], 8);
  def(`${key}_walk_up`, [12, 13, 14, 15], 8);
  def(`${key}_walk_left`, [16, 17, 18, 19], 8);
  def(`${key}_walk_right`, [20, 21, 22, 23], 8);

  def(`${key}_run_down`, [24, 25, 26, 27], 13);
  def(`${key}_run_up`, [28, 29, 30, 31], 13);
  def(`${key}_run_left`, [32, 33, 34, 35], 13);
  def(`${key}_run_right`, [36, 37, 38, 39], 13);

  def(`${key}_talk`, [40, 41], 4);
  def(`${key}_interact`, [42, 43], 6, 0);
  def(`${key}_farm`, [44, 45], 6, 1);
  def(`${key}_cook`, [46, 47], 6, 1);
  def(`${key}_sit`, [48, 49], 2);
}

export function getNpcPortraitUrl(npcId: string): string {
  if (npcId === 'aarav') return '/src/assets/images/portrait_aarav_1796699309380.jpg';
  const npc = NPCS.find((n) => n.id === npcId);
  if (npc?.portraitImage) return npc.portraitImage;
  if (portraitCache[npcId]) return portraitCache[npcId];

  const app = npc?.appearance ?? AARAV_APPEARANCE;
  const c = createCanvas(160, 160);
  const ctx = c.getContext('2d')!;

  // Warm parchment paper backdrop
  ctx.fillStyle = '#F5EFE2';
  ctx.fillRect(0, 0, 160, 160);
  drawWatercolorWash(ctx, 80, 72, 66, 62, app.accent, 0.18);
  drawWatercolorWash(ctx, 50, 120, 48, 40, app.top, 0.22);

  // Hand-drawn border
  ctx.strokeStyle = 'rgba(74, 53, 37, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, 144, 144);

  // Bust illustration
  ctx.save();
  ctx.translate(80, 148);
  ctx.scale(2.3, 2.3);
  drawCharacterFrame(ctx, -FRAME_W / 2, -FRAME_H + 14, app, 'down', 'idle', 0, npcId === 'aarav');
  ctx.restore();

  const url = c.toDataURL('image/png');
  portraitCache[npcId] = url;
  return url;
}

export class WatercolorRenderer {
  static buildAllTextures(scene: Phaser.Scene): void {
    // 1. Aarav spritesheet
    if (!scene.textures.exists('char_aarav')) {
      const c = buildCharacterCanvas(AARAV_APPEARANCE, true);
      const tex = scene.textures.addCanvas('char_aarav', c);
      if (tex) {
        for (let r = 0; r < SHEET_ROWS; r++) {
          for (let col = 0; col < SHEET_COLS; col++) {
            tex.add(r * SHEET_COLS + col, 0, col * FRAME_W, r * FRAME_H, FRAME_W, FRAME_H);
          }
        }
      }
      registerSheetAnimations(scene, 'char_aarav');
    }

    // 2. All 25 NPC spritesheets
    for (const npc of NPCS) {
      const key = `char_${npc.id}`;
      if (!scene.textures.exists(key)) {
        const c = buildCharacterCanvas(npc.appearance, false);
        const tex = scene.textures.addCanvas(key, c);
        if (tex) {
          for (let r = 0; r < SHEET_ROWS; r++) {
            for (let col = 0; col < SHEET_COLS; col++) {
              tex.add(r * SHEET_COLS + col, 0, col * FRAME_W, r * FRAME_H, FRAME_W, FRAME_H);
            }
          }
        }
        registerSheetAnimations(scene, key);
      }
    }

    // 3. Soft shadow & UI spark textures
    this.buildShadowAndEffects(scene);

    // 4. Ground washes
    this.buildGroundTextures(scene);

    // 5. Props & Buildings
    this.buildPropTextures(scene);

    // 6. Farm plots & crops
    this.buildFarmTextures(scene);
  }

  private static buildShadowAndEffects(scene: Phaser.Scene): void {
    if (!scene.textures.exists('shadow_oval')) {
      const c = createCanvas(48, 20);
      const ctx = c.getContext('2d')!;
      const g = ctx.createRadialGradient(24, 10, 2, 24, 10, 22);
      g.addColorStop(0, 'rgba(43, 30, 22, 0.32)');
      g.addColorStop(1, 'rgba(43, 30, 22, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 48, 20);
      scene.textures.addCanvas('shadow_oval', c);
    }

    if (!scene.textures.exists('rain_drop')) {
      const c = createCanvas(4, 18);
      const ctx = c.getContext('2d')!;
      ctx.strokeStyle = 'rgba(218, 232, 245, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(3, 1);
      ctx.lineTo(1, 17);
      ctx.stroke();
      scene.textures.addCanvas('rain_drop', c);
    }

    if (!scene.textures.exists('spark_gold')) {
      const c = createCanvas(16, 16);
      const ctx = c.getContext('2d')!;
      const g = ctx.createRadialGradient(8, 8, 1, 8, 8, 8);
      g.addColorStop(0, 'rgba(245, 210, 110, 0.95)');
      g.addColorStop(1, 'rgba(245, 210, 110, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 16, 16);
      scene.textures.addCanvas('spark_gold', c);
    }
  }

  private static buildGroundTextures(scene: Phaser.Scene): void {
    const themes: Record<string, { base: string; wash1: string; wash2: string; detail: string }> = {
      village_earth: { base: '#E6D6B8', wash1: '#D6BE96', wash2: '#B7C492', detail: '#8C7454' },
      home_interior: { base: '#DFC9A6', wash1: '#C9AE82', wash2: '#EBDAC0', detail: '#7A583B' },
      farmland_soil: { base: '#D4BE98', wash1: '#B5946B', wash2: '#9CB378', detail: '#6B5235' },
      market_cobble: { base: '#DDD0BA', wash1: '#C7B69B', wash2: '#D9A773', detail: '#7A6B58' },
      river_meadow: { base: '#BFD19B', wash1: '#9EB87C', wash2: '#DFD2B0', detail: '#5B7D47' },
      forest_moss: { base: '#A9BF8A', wash1: '#85A368', wash2: '#C7B88F', detail: '#49693A' },
      palace_sandstone: { base: '#E3CBA6', wash1: '#CCAC80', wash2: '#B59B78', detail: '#785B3C' },
      temple_stone: { base: '#D5CBB8', wash1: '#B8AB94', wash2: '#C4A57B', detail: '#695C4C' },
    };

    for (const [theme, pal] of Object.entries(themes)) {
      const key = `ground_${theme}`;
      if (scene.textures.exists(key)) continue;
      const c = createCanvas(256, 256);
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = pal.base;
      ctx.fillRect(0, 0, 256, 256);

      // Soft wet-on-wet watercolor blooms
      for (let i = 0; i < 16; i++) {
        const x = ((i * 73) % 240) + 8;
        const y = ((i * 119) % 240) + 8;
        const r = 24 + (i % 4) * 14;
        drawWatercolorWash(ctx, x, y, r, r * 0.78, i % 2 === 0 ? pal.wash1 : pal.wash2, 0.25);
      }

      // Subtle hand-drawn watercolor paper flecks & grass tufts / stone joints
      ctx.strokeStyle = pal.detail;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.24;
      for (let i = 0; i < 28; i++) {
        const x = (i * 53 + 17) % 244;
        const y = (i * 97 + 23) % 244;
        if (theme === 'market_cobble' || theme === 'palace_sandstone' || theme === 'temple_stone') {
          ctx.strokeRect(x, y, 18 + (i % 3) * 6, 12 + (i % 2) * 4);
        } else if (theme === 'home_interior') {
          ctx.beginPath();
          ctx.moveTo(0, (i * 32) % 256);
          ctx.lineTo(256, (i * 32) % 256);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x - 3, y - 6);
          ctx.moveTo(x, y);
          ctx.lineTo(x + 3, y - 5);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      scene.textures.addCanvas(key, c);
    }
  }

  private static buildPropTextures(scene: Phaser.Scene): void {
    const ink = '#2B1E16';

    const make = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
      if (scene.textures.exists(key)) return;
      const c = createCanvas(w, h);
      const ctx = c.getContext('2d')!;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      draw(ctx);
      scene.textures.addCanvas(key, c);
    };

    // Aarav's Cottage
    make('prop_house_aarav', 200, 160, (ctx) => {
      // Mud-ochre walls
      ctx.fillStyle = '#E8D5B5';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.fillRect(24, 68, 152, 78);
      ctx.strokeRect(24, 68, 152, 78);
      // Terracotta roof
      ctx.fillStyle = '#C85A32';
      ctx.beginPath();
      ctx.moveTo(10, 74);
      ctx.lineTo(100, 16);
      ctx.lineTo(190, 74);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Roof tile lines
      ctx.strokeStyle = 'rgba(43,30,22,0.35)';
      ctx.lineWidth = 1.2;
      for (let x = 35; x <= 165; x += 20) {
        ctx.beginPath();
        ctx.moveTo(100, 18);
        ctx.lineTo(x, 73);
        ctx.stroke();
      }
      // Door & wooden verandah posts
      ctx.fillStyle = '#73482B';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.fillRect(84, 96, 32, 50);
      ctx.strokeRect(84, 96, 32, 50);
      // Window + marigold garland
      ctx.fillStyle = '#4B6B7D';
      ctx.fillRect(42, 92, 24, 22);
      ctx.strokeRect(42, 92, 24, 22);
      ctx.fillStyle = '#E88725';
      for (let x = 40; x <= 160; x += 14) {
        ctx.beginPath();
        ctx.arc(x, 76 + Math.sin(x) * 2, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Village Cottage
    make('prop_house_village', 180, 145, (ctx) => {
      ctx.fillStyle = '#EADAC2';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.fillRect(20, 62, 140, 70);
      ctx.strokeRect(20, 62, 140, 70);
      ctx.fillStyle = '#B86239';
      ctx.beginPath();
      ctx.moveTo(8, 66);
      ctx.lineTo(36, 20);
      ctx.lineTo(144, 20);
      ctx.lineTo(172, 66);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6B4226';
      ctx.fillRect(74, 86, 30, 46);
      ctx.strokeRect(74, 86, 30, 46);
    });

    // Tea Stall Hut
    make('prop_tea_stall_hut', 220, 150, (ctx) => {
      ctx.fillStyle = '#E6D6BC';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.fillRect(22, 52, 176, 84);
      ctx.strokeRect(22, 52, 176, 84);
      // Striped canopy
      ctx.fillStyle = '#D99B26';
      ctx.beginPath();
      ctx.moveTo(10, 60);
      ctx.lineTo(30, 22);
      ctx.lineTo(190, 22);
      ctx.lineTo(210, 60);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#C85A32';
      for (let x = 35; x < 185; x += 32) {
        ctx.fillRect(x, 23, 14, 36);
      }
      // Wooden service counter & brass samovar
      ctx.fillStyle = '#8C5E3C';
      ctx.fillRect(36, 98, 148, 22);
      ctx.strokeRect(36, 98, 148, 22);
      ctx.fillStyle = '#D9A441';
      ctx.beginPath();
      ctx.arc(72, 88, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Market Canopy
    make('prop_market_canopy', 220, 140, (ctx) => {
      ctx.fillStyle = '#C85A32';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(14, 20, 192, 54, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#F5EFE2';
      for (let x = 28; x < 190; x += 36) {
        ctx.fillRect(x, 21, 16, 52);
      }
      ctx.fillStyle = '#7A5438';
      ctx.fillRect(28, 74, 8, 52);
      ctx.fillRect(184, 74, 8, 52);
      ctx.fillStyle = '#9C734B';
      ctx.fillRect(26, 96, 168, 24);
      ctx.strokeRect(26, 96, 168, 24);
    });

    // Banyan Tree
    make('prop_banyan_tree', 180, 165, (ctx) => {
      // Trunk + aerial roots
      ctx.fillStyle = '#73543A';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(74, 152);
      ctx.lineTo(78, 86);
      ctx.lineTo(104, 86);
      ctx.lineTo(108, 152);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#6B4C33';
      ctx.lineWidth = 2.4;
      for (const rx of [44, 58, 122, 136]) {
        ctx.beginPath();
        ctx.moveTo(rx, 80);
        ctx.lineTo(rx - 2, 146);
        ctx.stroke();
      }
      // Lush watercolor canopy
      const puffs = [
        { x: 90, y: 56, r: 46, c: '#4E7A58' },
        { x: 52, y: 66, r: 34, c: '#5D8C63' },
        { x: 128, y: 66, r: 34, c: '#426B4B' },
        { x: 74, y: 40, r: 30, c: '#74A16D' },
        { x: 112, y: 42, r: 28, c: '#5F8F5B' },
      ];
      for (const p of puffs) {
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });

    // Peepal Tree
    make('prop_peepal_tree', 140, 140, (ctx) => {
      ctx.fillStyle = '#876B52';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.fillRect(62, 76, 16, 54);
      ctx.strokeRect(62, 76, 16, 54);
      for (const p of [
        { x: 70, y: 50, r: 36, c: '#5C8A5E' },
        { x: 46, y: 60, r: 24, c: '#73A16B' },
        { x: 94, y: 60, r: 24, c: '#4C784E' },
      ]) {
        ctx.fillStyle = p.c;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    });

    // Palm Tree
    make('prop_palm_tree', 110, 145, (ctx) => {
      ctx.strokeStyle = '#7A593E';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(55, 138);
      ctx.quadraticCurveTo(46, 86, 62, 42);
      ctx.stroke();
      ctx.fillStyle = '#4E7A58';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      for (let a = 0; a < 6; a++) {
        const ang = (a / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(62 + Math.cos(ang) * 24, 42 + Math.sin(ang) * 14, 22, 6, ang, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    });

    // Temple Shrine
    make('prop_temple_shrine', 220, 160, (ctx) => {
      ctx.fillStyle = '#DFCBB0';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.fillRect(36, 78, 148, 66);
      ctx.strokeRect(36, 78, 148, 66);
      // Shikhara dome tower
      ctx.fillStyle = '#D99B26';
      ctx.beginPath();
      ctx.moveTo(54, 78);
      ctx.quadraticCurveTo(110, 10, 166, 78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Sanctum arch
      ctx.fillStyle = '#4A3628';
      ctx.beginPath();
      ctx.roundRect(90, 98, 40, 46, [18, 18, 0, 0]);
      ctx.fill();
      ctx.stroke();
    });

    // Palace Gate
    make('prop_palace_gate', 320, 145, (ctx) => {
      ctx.fillStyle = '#D6B084';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.fillRect(16, 44, 288, 92);
      ctx.strokeRect(16, 44, 288, 92);
      // Twin chhatri domes
      ctx.fillStyle = '#C87D4E';
      for (const dx of [64, 256]) {
        ctx.beginPath();
        ctx.arc(dx, 44, 28, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
      }
      // Grand cusped arch
      ctx.fillStyle = '#3B2C22';
      ctx.beginPath();
      ctx.roundRect(114, 62, 92, 74, [42, 42, 0, 0]);
      ctx.fill();
      ctx.stroke();
    });

    // Palace Pillar
    make('prop_palace_pillar', 60, 96, (ctx) => {
      ctx.fillStyle = '#D6B68B';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.fillRect(14, 16, 32, 70);
      ctx.strokeRect(14, 16, 32, 70);
      ctx.fillRect(8, 10, 44, 10);
      ctx.strokeRect(8, 10, 44, 10);
      ctx.fillRect(8, 80, 44, 10);
      ctx.strokeRect(8, 80, 44, 10);
    });

    // Palace Fountain
    make('prop_palace_fountain', 136, 116, (ctx) => {
      ctx.fillStyle = '#C9AC86';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(68, 64, 56, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#6D92A6';
      ctx.beginPath();
      ctx.ellipse(68, 64, 42, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#D9B990';
      ctx.beginPath();
      ctx.arc(68, 58, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });

    // Bookshelf
    make('prop_palace_bookshelf', 160, 78, (ctx) => {
      ctx.fillStyle = '#6E472B';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.fillRect(6, 8, 148, 62);
      ctx.strokeRect(6, 8, 148, 62);
      ctx.fillStyle = '#C85A32';
      for (let x = 18; x < 142; x += 16) {
        ctx.fillStyle = x % 32 === 2 ? '#D99B26' : '#8A3B2B';
        ctx.fillRect(x, 16, 10, 20);
        ctx.fillRect(x, 42, 10, 20);
      }
    });

    // Royal Bed
    make('prop_palace_bed', 156, 116, (ctx) => {
      ctx.fillStyle = '#73482B';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.fillRect(10, 12, 136, 92);
      ctx.strokeRect(10, 12, 136, 92);
      ctx.fillStyle = '#C85A32';
      ctx.fillRect(18, 36, 120, 60);
      ctx.fillStyle = '#F5EFE2';
      ctx.fillRect(24, 20, 44, 18);
      ctx.fillRect(88, 20, 44, 18);
    });

    // Sundial
    make('prop_palace_sundial', 124, 116, (ctx) => {
      ctx.fillStyle = '#9E8E7A';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(62, 60, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#D99B26';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(62, 60, 32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(62, 60);
      ctx.lineTo(84, 38);
      ctx.stroke();
    });

    // Brazier
    make('prop_brazier', 52, 64, (ctx) => {
      ctx.fillStyle = '#4A3C31';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.fillRect(18, 30, 16, 26);
      ctx.beginPath();
      ctx.ellipse(26, 28, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E3682B';
      ctx.beginPath();
      ctx.arc(26, 20, 9, 0, Math.PI * 2);
      ctx.fill();
    });

    // Well
    make('prop_well', 80, 80, (ctx) => {
      ctx.fillStyle = '#B8A894';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(40, 44, 30, 22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3B647A';
      ctx.beginPath();
      ctx.ellipse(40, 40, 20, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    // Fence
    make('prop_wooden_fence', 120, 28, (ctx) => {
      ctx.fillStyle = '#8C5E3C';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.fillRect(4, 8, 112, 6);
      ctx.strokeRect(4, 8, 112, 6);
      for (const x of [10, 44, 78, 104]) {
        ctx.fillRect(x, 2, 7, 22);
        ctx.strokeRect(x, 2, 7, 22);
      }
    });

    // Wooden Bridge
    make('prop_bridge', 116, 144, (ctx) => {
      ctx.fillStyle = '#9C6B43';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.fillRect(10, 6, 96, 132);
      ctx.strokeRect(10, 6, 96, 132);
      for (let y = 16; y < 134; y += 16) {
        ctx.beginPath();
        ctx.moveTo(10, y);
        ctx.lineTo(106, y);
        ctx.stroke();
      }
    });

    // Boat
    make('prop_boat', 116, 60, (ctx) => {
      ctx.fillStyle = '#8C5E3C';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(8, 30);
      ctx.quadraticCurveTo(58, 52, 108, 30);
      ctx.quadraticCurveTo(58, 10, 8, 30);
      ctx.fill();
      ctx.stroke();
    });

    // Flowers cluster
    make('prop_flowers', 64, 48, (ctx) => {
      const cols = ['#E88725', '#D99B26', '#C85A32', '#F2E2B8'];
      for (let i = 0; i < 8; i++) {
        const fx = 10 + (i * 17) % 44;
        const fy = 10 + (i * 23) % 28;
        ctx.fillStyle = '#4E7A58';
        ctx.beginPath();
        ctx.arc(fx, fy + 4, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.arc(fx, fy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Rock
    make('prop_rock', 76, 56, (ctx) => {
      ctx.fillStyle = '#9E9386';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(38, 32, 28, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  private static buildFarmTextures(scene: Phaser.Scene): void {
    const ink = '#3D2B1F';
    const make = (key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) => {
      if (scene.textures.exists(key)) return;
      const c = createCanvas(w, h);
      const ctx = c.getContext('2d')!;
      draw(ctx);
      scene.textures.addCanvas(key, c);
    };

    make('plot_untilled', 74, 62, (ctx) => {
      ctx.fillStyle = 'rgba(180, 152, 108, 0.55)';
      ctx.strokeStyle = 'rgba(74, 53, 37, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(4, 4, 66, 54, 8);
      ctx.fill();
      ctx.stroke();
    });

    make('plot_tilled', 74, 62, (ctx) => {
      ctx.fillStyle = '#9C734B';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(4, 4, 66, 54, 8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(43,30,22,0.35)';
      for (const y of [18, 31, 44]) {
        ctx.beginPath();
        ctx.moveTo(12, y);
        ctx.lineTo(62, y);
        ctx.stroke();
      }
    });

    make('plot_watered', 74, 62, (ctx) => {
      ctx.fillStyle = '#6B492D';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(4, 4, 66, 54, 8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(130, 175, 200, 0.35)';
      for (const y of [18, 31, 44]) {
        ctx.beginPath();
        ctx.moveTo(12, y);
        ctx.lineTo(62, y);
        ctx.stroke();
      }
    });
  }
}
