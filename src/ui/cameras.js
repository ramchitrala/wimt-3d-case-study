// The four camera modes from the concept film.
export const CAMERAS = [
  { id: 'chase', label: 'Chase' },
  { id: 'cab', label: "Driver's cab" },
  { id: 'side', label: 'Side' },
  { id: 'orbit', label: 'Orbit' },
]

export function nextCamera(mode) {
  const i = CAMERAS.findIndex((c) => c.id === mode)
  return CAMERAS[(i + 1) % CAMERAS.length].id
}

export const cameraLabel = (mode) => CAMERAS.find((c) => c.id === mode)?.label ?? mode
