import type { SharedPlanPayload } from './sharePlan';

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const testLine = current ? `${current} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = testLine;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function renderShareCardPngDataUrl(payload: SharedPlanPayload): string | null {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Canvas background (soft alabaster)
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 1200, 630);

  // Outer card frame
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 36, 36, 1128, 558, 24);
  ctx.fill();
  ctx.stroke();

  // Top header text
  ctx.fillStyle = '#0F766E';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('CLEARBREATH · FAMILY CLEAN AIR PLAN', 76, 94);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 16px "JetBrains Mono", monospace';
  const codeText = `${payload.planCode} · ${payload.createdAt}`;
  const codeWidth = ctx.measureText(codeText).width;
  ctx.fillText(codeText, 1124 - codeWidth, 94);

  // Main Headline
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 40px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(`${payload.city} — AQI ${payload.aqi} (${payload.severity})`, 76, 152);

  ctx.fillStyle = '#475569';
  ctx.font = '400 20px "Public Sans", system-ui, sans-serif';
  ctx.fillText(
    `${payload.familySize}-member household daily routine & emission protection snapshot`,
    76,
    188,
  );

  // Divider
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(76, 214);
  ctx.lineTo(1124, 214);
  ctx.stroke();

  // 3 KPI Columns
  const metrics = [
    {
      label: 'INDOOR PM2.5 DROP',
      value: `-${payload.pm25DropPct}%`,
      sub: 'Daily indoor exposure cut',
      color: '#0F766E',
    },
    {
      label: 'EST. INDOOR AQI',
      value: `~${payload.indoorAqi}`,
      sub: `vs ${payload.aqi} outdoor`,
      color: '#0F172A',
    },
    {
      label: 'COMMUNITY CO2 SAVED',
      value: `${payload.co2SavedKg} kg/day`,
      sub: `${payload.weeklyCo2Kg} kg/week saved`,
      color: '#15803D',
    },
  ];

  metrics.forEach((metric, idx) => {
    const x = 76 + idx * 356;
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, x, 238, 332, 126, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '600 13px "Public Sans", system-ui, sans-serif';
    ctx.fillText(metric.label, x + 22, 270);

    ctx.fillStyle = metric.color;
    ctx.font = '700 36px "JetBrains Mono", monospace';
    ctx.fillText(metric.value, x + 22, 316);

    ctx.fillStyle = '#475569';
    ctx.font = '400 15px "Public Sans", system-ui, sans-serif';
    ctx.fillText(metric.sub, x + 22, 344);
  });

  // Top Actions List
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 17px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `Active Daily Actions (${payload.actions.length})`,
    76,
    404,
  );

  const visibleActions = payload.actions.slice(0, 3);
  if (visibleActions.length === 0) {
    ctx.fillStyle = '#64748B';
    ctx.font = '400 16px "Public Sans", system-ui, sans-serif';
    ctx.fillText('Customize habits in ClearBreath to build your family checklist.', 76, 438);
  } else {
    let cursorY = 436;
    visibleActions.forEach((action, index) => {
      ctx.fillStyle = '#0F766E';
      ctx.font = '700 16px "JetBrains Mono", monospace';
      ctx.fillText(`0${index + 1}.`, 76, cursorY);

      ctx.fillStyle = '#1E293B';
      ctx.font = '500 16px "Public Sans", system-ui, sans-serif';
      const wrapped = wrapCanvasText(ctx, action.title, 820);
      ctx.fillText(wrapped[0] ?? action.title, 118, cursorY);

      ctx.fillStyle = '#0F766E';
      ctx.font = '600 15px "JetBrains Mono", monospace';
      const rightLabel = `-${action.pm25Pct}% PM2.5 · ${action.co2Kg} kg CO2`;
      const rightWidth = ctx.measureText(rightLabel).width;
      ctx.fillText(rightLabel, 1124 - rightWidth, cursorY);

      cursorY += 34;
    });
  }

  // Footer note
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(76, 542);
  ctx.lineTo(1124, 542);
  ctx.stroke();

  ctx.fillStyle = '#64748B';
  ctx.font = '400 14px "Public Sans", system-ui, sans-serif';
  ctx.fillText(
    'ClearBreath Urban Air Quality Assistant · Guidance supports everyday clean-air habits and does not replace medical advice.',
    76,
    572,
  );

  return canvas.toDataURL('image/png');
}
