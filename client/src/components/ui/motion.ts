// Shared motion tokens. Everything that answers a tap uses a spring so it
// feels physical; nothing here runs longer than about a quarter of a second.

export const spring = {
  // Selection pills, tab indicators, toggles.
  snap: { type: 'spring', stiffness: 520, damping: 38, mass: 0.8 },
  // Sheets, drawers and the cart bar.
  sheet: { type: 'spring', stiffness: 380, damping: 36, mass: 0.9 },
  // Small confirmations: a count bumping, a tile acknowledging a tap.
  pop: { type: 'spring', stiffness: 700, damping: 22, mass: 0.6 },
} as const;

export const ease = {
  out: [0.2, 0.9, 0.25, 1],
} as const;

export const press = { scale: 0.96 } as const;
