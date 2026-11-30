// The council's seats in the Temple scene. Seats come from config/oracles.ts, mapped to this
// client-safe shape by the server page (app/page.tsx), so the oracle config never ships to the browser.

export interface Seat {
  id: string; // Oracle id (matches the ids in /api/ask events)
  displayName: string; // Provider name shown under the wizard
  color: string; // Robe and glow color
}

export interface ArcSpec {
  centerXPct: number;
  centerYPct: number;
  radiusXPct: number;
  radiusYPct: number;
  startDeg: number;
  endDeg: number;
}

export interface SeatPosition {
  xPct: number;
  yPct: number;
}

// Evenly spaced points from startDeg to endDeg on an ellipse (y grows downward, like CSS).
export function arcPositions(count: number, arc: ArcSpec): SeatPosition[] {
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const rad = ((arc.startDeg + (arc.endDeg - arc.startDeg) * t) * Math.PI) / 180;
    return {
      xPct: arc.centerXPct + arc.radiusXPct * Math.cos(rad),
      yPct: arc.centerYPct - arc.radiusYPct * Math.sin(rad),
    };
  });
}
