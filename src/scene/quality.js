// Rendering tiers. Phones with little memory, few cores or small textures get 'low'; touch phones
// never get 'high', whatever they report, so a mid-range phone keeps its frame rate.

export const TIERS = {
  low: { drawM: 6000, builds: 1, dprCap: 1, outerStride: 2, antialias: false, logDepth: false, fog: 0.00034, far: 9000 },
  medium: { drawM: 12000, builds: 2, dprCap: 1.5, outerStride: 1, antialias: true, logDepth: true, fog: 0.00022, far: 16000 },
  high: { drawM: 20000, builds: 3, dprCap: 2, outerStride: 1, antialias: true, logDepth: true, fog: 0.00014, far: 26000 },
}

export function pickQuality({ deviceMemory, hardwareConcurrency, maxTextureSize, coarsePointer = false } = {}) {
  const weak =
    (deviceMemory !== undefined && deviceMemory <= 4) ||
    (hardwareConcurrency !== undefined && hardwareConcurrency <= 4) ||
    (maxTextureSize !== undefined && maxTextureSize < 8192)
  if (weak) return 'low'
  if (deviceMemory >= 8 && hardwareConcurrency >= 8) return coarsePointer ? 'medium' : 'high'
  return 'medium'
}

export const pixelRatio = (tier, dpr = 1) => Math.min(dpr || 1, TIERS[tier].dprCap)
