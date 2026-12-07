export type CardRatio = 'square' | 'portrait' | 'landscape';

export interface ShareCardData {
  gameName: string;
  scoreText: string;
  unit: string;
  rankText: string;
  pbText: string;
  inputText: string;
  dateText: string;
  tagline: string;
  accent: string;
  direction?: 'ltr' | 'rtl';
}

const SIZES: Record<CardRatio, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 },
  portrait: { width: 1080, height: 1920 },
  landscape: { width: 1920, height: 1080 },
};

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function drawCard(ctx: CanvasRenderingContext2D, data: ShareCardData, ratio: CardRatio) {
  const { width, height } = SIZES[ratio];
  ctx.clearRect(0, 0, width, height);
  ctx.direction = data.direction ?? 'ltr';
  ctx.textAlign = 'left';

  // Background
  ctx.fillStyle = '#0B0E15';
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width * 0.85, 0, 0, width * 0.85, 0, width * 0.9);
  glow.addColorStop(0, `${data.accent}40`);
  glow.addColorStop(1, '#0B0E1500');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  const pad = Math.round(width * 0.075);
  const markSize = Math.round(Math.min(width, height) * 0.032);

  // Brand mark
  ctx.strokeStyle = data.accent;
  ctx.lineWidth = Math.max(3, markSize * 0.22);
  ctx.lineCap = 'round';
  const mx = pad + markSize;
  const my = pad + markSize;
  ctx.beginPath();
  ctx.moveTo(mx, my - markSize);
  ctx.lineTo(mx, my + markSize);
  ctx.moveTo(mx - markSize, my);
  ctx.lineTo(mx + markSize, my);
  ctx.stroke();

  ctx.fillStyle = '#F0F3FA';
  ctx.font = `800 ${Math.round(width * 0.032)}px system-ui, -apple-system, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.fillText('AXIES', mx + markSize * 1.6, my);

  ctx.fillStyle = '#9BA8BE';
  ctx.font = `600 ${Math.round(width * 0.013)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(data.tagline, mx + markSize * 1.6, my + markSize * 1.5);

  // Game name
  const gameY = Math.round(height * (ratio === 'portrait' ? 0.3 : 0.26));
  ctx.fillStyle = data.accent;
  ctx.font = `600 ${Math.round(width * 0.018)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(data.gameName, pad, gameY, width - 2 * pad);

  // Score
  const scoreSize = Math.round(Math.min(width, height) * (ratio === 'portrait' ? 0.16 : 0.18));
  ctx.fillStyle = '#F0F3FA';
  ctx.font = `800 ${scoreSize}px system-ui, -apple-system, sans-serif`;
  ctx.textBaseline = 'alphabetic';
  const scoreMax = (width - 2 * pad) * 0.78;
  ctx.fillText(data.scoreText, pad, gameY + scoreSize * 1.02, scoreMax);
  const scoreWidth = Math.min(scoreMax, ctx.measureText(data.scoreText).width);

  ctx.fillStyle = '#9BA8BE';
  ctx.font = `600 ${Math.round(width * 0.022)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(data.unit, pad + scoreWidth + width * 0.018, gameY + scoreSize * 0.98);

  // Divider
  const dividerY = gameY + scoreSize * 1.28;
  ctx.strokeStyle = '#283247';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad, dividerY);
  ctx.lineTo(width - pad, dividerY);
  ctx.stroke();

  // Rank pill
  const pillY = dividerY + Math.round(height * 0.05);
  const pillH = Math.round(height * 0.065);
  const pillW = Math.round(width * 0.42);
  roundRect(ctx, pad, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = `${data.accent}22`;
  ctx.fill();
  ctx.strokeStyle = `${data.accent}66`;
  ctx.stroke();
  ctx.fillStyle = data.accent;
  ctx.font = `700 ${Math.round(pillH * 0.38)}px system-ui, -apple-system, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.fillText(data.rankText, pad + pillH * 0.5, pillY + pillH / 2, pillW - pillH);

  // Personal best + conditions
  const metaY = pillY + pillH + Math.round(height * 0.07);
  ctx.fillStyle = '#9BA8BE';
  ctx.font = `500 ${Math.round(width * 0.016)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(data.pbText, pad, metaY, width - 2 * pad);
  ctx.fillText(data.inputText, pad, metaY + Math.round(height * 0.035), width - 2 * pad);
  ctx.fillText(data.dateText, pad, metaY + Math.round(height * 0.07), width - 2 * pad);

  // Footer
  ctx.fillStyle = '#6B7890';
  ctx.font = `500 ${Math.round(width * 0.013)}px system-ui, -apple-system, sans-serif`;
  ctx.fillText(data.tagline, pad, height - pad, width * 0.65);
  ctx.textAlign = 'right';
  ctx.fillText('AXIES', width - pad, height - pad);
  ctx.textAlign = 'left';
}

export async function generateResultCard(
  data: ShareCardData,
  ratio: CardRatio,
): Promise<Blob | null> {
  const { width, height } = SIZES[ratio];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  drawCard(ctx, data, ratio);
  return new Promise<Blob | null>((resolve, reject) => {
    const release = () => { canvas.width = 0; canvas.height = 0; };
    try {
      canvas.toBlob((blob) => { release(); resolve(blob); }, 'image/png');
    } catch (error) { release(); reject(error); }
  });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  try {
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
