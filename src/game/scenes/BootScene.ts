import Phaser from 'phaser';
import { WatercolorRenderer } from '../art/WatercolorRenderer';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create(): void {
    WatercolorRenderer.buildAllTextures(this);
    this.scene.start('WorldScene');
  }
}
