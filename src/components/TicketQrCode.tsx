interface TicketQrCodeProps {
  value: string;
  size?: number;
}

/**
 * Génère une matrice QR visuelle déterministe à partir du code du billet
 */
export function TicketQrCode({ value, size = 148 }: TicketQrCodeProps) {
  const gridSize = 21;
  const cells: boolean[][] = Array.from({ length: gridSize }, () =>
    Array.from({ length: gridSize }, () => false)
  );

  // Fonction simple pour marquer les 3 carrés de repère QR
  const drawFinder = (startRow: number, startCol: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        cells[startRow + r][startCol + c] = isBorder || isCenter;
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, gridSize - 7);
  drawFinder(gridSize - 7, 0);

  // Remplissage déterministe basé sur le hash du code billet
  let seed = 2166136261;
  for (let i = 0; i < value.length; i++) {
    seed ^= value.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= gridSize - 8;
      const inBottomLeft = r >= gridSize - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;

      seed ^= (r * 31 + c * 17) & 0xff;
      seed = Math.imul(seed, 16777619);
      cells[r][c] = (Math.abs(seed) % 10) < 5;
    }
  }

  const cellUnit = 100 / gridSize;

  return (
    <div className="inline-flex flex-col items-center rounded-2xl border border-neutral-200 bg-white p-3">
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        role="img"
        aria-label={`QR Code du billet ${value}`}
        className="block"
      >
        <rect width="100" height="100" fill="#FFFFFF" />
        {cells.map((row, r) =>
          row.map((filled, c) =>
            filled ? (
              <rect
                key={`${r}-${c}`}
                x={c * cellUnit}
                y={r * cellUnit}
                width={cellUnit + 0.15}
                height={cellUnit + 0.15}
                fill="#0D0D10"
              />
            ) : null
          )
        )}
      </svg>
      <span className="mt-2 font-mono text-xs font-semibold tracking-wider text-neutral-800 tabular-nums">
        {value}
      </span>
    </div>
  );
}
