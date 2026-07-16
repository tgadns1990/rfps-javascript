export const COMBAT_FEEDBACK = Object.freeze({
  enemyHitFlash: 0.14,
  bloodParticles: 6,
  headshotBloodParticles: 12,
  maxBloodParticles: 48,
  corpseLifetime: 1.9,
  damageVignetteDuration: 360,
  cameraShake: 0.012,
  lowHealthThreshold: 0.3,
  damageSoundCooldown: 0.16,
})

export const GENERATED_AUDIO = Object.freeze({
  playerHit: { frequency: 92, endFrequency: 48, duration: 0.13, volume: 0.16, type: 'sawtooth' },
  playerHeavyHit: { frequency: 74, endFrequency: 38, duration: 0.19, volume: 0.22, type: 'square' },
  enemyHit: { frequency: 145, endFrequency: 82, duration: 0.055, volume: 0.055, type: 'sawtooth' },
  heartbeat: { frequency: 54, endFrequency: 44, duration: 0.12, volume: 0.07, type: 'sine' },
  heal: { frequency: 280, endFrequency: 520, duration: 0.2, volume: 0.08, type: 'sine' },
  arShot: { frequency: 118, endFrequency: 42, duration: 0.075, volume: 0.11, type: 'square' },
  bossSpawn: { frequency: 68, endFrequency: 31, duration: 0.8, volume: 0.2, type: 'sawtooth' },
  bossBasic: { frequency: 105, endFrequency: 62, duration: 0.22, volume: 0.12, type: 'square' },
  bossSlam: { frequency: 82, endFrequency: 35, duration: 0.42, volume: 0.18, type: 'sawtooth' },
  bossCharge: { frequency: 155, endFrequency: 58, duration: 0.48, volume: 0.14, type: 'sawtooth' },
  bossRoar: { frequency: 74, endFrequency: 39, duration: 0.65, volume: 0.19, type: 'square' },
  bossShockwave: { frequency: 96, endFrequency: 28, duration: 0.55, volume: 0.2, type: 'sawtooth' },
  bossPhase: { frequency: 120, endFrequency: 32, duration: 0.9, volume: 0.22, type: 'square' },
  bossDeath: { frequency: 66, endFrequency: 22, duration: 1.2, volume: 0.24, type: 'sawtooth' },
})
