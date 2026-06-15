export type KeyMode = 'green' | 'blue' | 'custom';

export interface KeySettings {
  mode: KeyMode;
  tolerance: number; // 0 - 100
  softness: number;  // 0 - 100
  spill: number;     // 0 - 100
  customColor: { r: number; g: number; b: number };
}

export interface BackgroundPreset {
  id: string;
  name: string;
  url: string; // URL or solid color representation
  isColor: boolean;
  type: string;
}

export interface SimulatedSource {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export interface RenderingStats {
  fps: number;
  width: number;
  height: number;
  latencyMs: number;
}
