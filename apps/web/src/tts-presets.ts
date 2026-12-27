export interface TtsCommandPreset {
  id: string;
  label: string;
  models: string[];
  command: [number, number];
}

// Verified against MIoT specs and community model reports (e.g. idootop/mi-gpt#92).
export const TTS_COMMAND_PRESETS: TtsCommandPreset[] = [
  {
    id: '5-3',
    label: '[5, 3] 小爱音箱 Play 增强版 (L05C) / Play (L05B) / 家庭屏 Mini (ASX4B)',
    models: ['L05C', 'L05B', 'ASX4B'],
    command: [5, 3],
  },
  {
    id: '5-1',
    label: '[5, 1] 小爱音箱 Pro (LX06) / Play 2019 (LX05) / S12 / LX5A / L06A / LX01 / LX04',
    models: ['LX06', 'LX05', 'S12', 'LX5A', 'L06A', 'LX01', 'LX04'],
    command: [5, 1],
  },
  {
    id: '7-3',
    label: '[7, 3] Xiaomi 智能音箱 Pro (OH2P) / AI 二代 (L15A) / Sound Pro (L17A) / 家庭屏 6/10 / X08E',
    models: ['OH2P', 'L15A', 'L17A', 'X10A', 'X6A', 'X08E'],
    command: [7, 3],
  },
  {
    id: '3-1',
    label: '[3, 1] 小爱音箱 Art (L09A)',
    models: ['L09A'],
    command: [3, 1],
  },
];

export function matchTtsCommandPreset(command: [number, number] | undefined): string {
  if (!command) return '';
  const match = TTS_COMMAND_PRESETS.find(
    (preset) => preset.command[0] === command[0] && preset.command[1] === command[1],
  );
  return match ? match.id : 'custom';
}
