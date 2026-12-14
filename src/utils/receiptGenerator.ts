import { SITE } from '../data/siteData';
import { PaymentStatus } from '../services/studioStore';

export interface ReceiptCardInput {
  trackingCode: string;
  clientName: string;
  designType: string;
  amount: string;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  eta: string;
  issuedDate?: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): number {
  const words = text.split(/\s+/).filter(Boolean);
  let line = '';
  let currY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currY);
      line = words[i];
      currY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currY);
  }
  return currY;
}

export function formatPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'PAID IN FULL';
    case 'deposit_paid':
      return 'DEPOSIT PAID';
    default:
      return 'OFFICIAL QUOTE';
  }
}

export function buildReceiptSummaryText(input: ReceiptCardInput): string {
  const statusLabel =
    input.paymentStatus === 'paid'
      ? 'Paid in full'
      : input.paymentStatus === 'deposit_paid'
        ? 'Deposit received'
        : 'Quote / Awaiting payment';
  const amountText = input.amount.trim()
    ? input.amount.trim().toUpperCase().startsWith('GH')
      ? input.amount.trim()
      : `GH₵${input.amount.trim()}`
    : 'Confirmed on WhatsApp';

  return [
    `*Smart Don Graphics Design — ${input.paymentStatus === 'unpaid' ? 'Official Quote' : 'Payment Receipt'}*`,
    `Order Code: ${input.trackingCode}`,
    `Client: ${input.clientName}`,
    `Service: ${input.designType}`,
    `Amount: ${amountText}`,
    `Payment Status: ${statusLabel} (${input.paymentMethod || 'MTN MoMo'})`,
    `Target Delivery: ${input.eta || 'Within 24 hours'}`,
    '',
    `Pay via ${SITE.payments[0]?.provider || 'MTN Mobile Money'}: ${SITE.payments[0]?.number || '0257201644'} (${SITE.payments[0]?.accountName || 'Ali Sulemana'})`,
  ].join('\n');
}

/**
 * Generates and downloads a branded Smart Don Graphics Design quote/payment receipt PNG.
 */
export function downloadBrandedReceiptCard(input: ReceiptCardInput): void {
  const width = 900;
  const height = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background
  ctx.fillStyle = '#f4f1ff';
  ctx.fillRect(0, 0, width, height);

  // Outer card
  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, 44, 44, width - 88, height - 88, 36);
  ctx.fill();
  ctx.strokeStyle = '#d8d3f5';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Indigo header band
  ctx.save();
  drawRoundedRect(ctx, 44, 44, width - 88, 224, 36);
  ctx.clip();
  ctx.fillStyle = '#14123a';
  ctx.fillRect(44, 44, width - 88, 224);

  // Decorative studio camera mark circle
  ctx.strokeStyle = '#ffb400';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(124, 152, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ff3d81';
  ctx.beginPath();
  ctx.arc(124, 152, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 36px system-ui, -apple-system, sans-serif';
  ctx.fillText('Smart Don Graphics Design', 184, 144);

  ctx.fillStyle = '#cfcbff';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Tamale, Ghana · WhatsApp ${SITE.whatsappFormatted}`, 184, 184);

  // Document type badge
  const isPaid = input.paymentStatus === 'paid';
  const isDeposit = input.paymentStatus === 'deposit_paid';
  const badgeColor = isPaid ? '#1faa59' : isDeposit ? '#ffb400' : '#ff3d81';
  const badgeTextColor = isDeposit ? '#14123a' : '#ffffff';
  const badgeLabel = formatPaymentStatusLabel(input.paymentStatus);

  ctx.fillStyle = badgeColor;
  drawRoundedRect(ctx, 94, 214, 250, 40, 20);
  ctx.fill();
  ctx.fillStyle = badgeTextColor;
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(badgeLabel, 118, 240);
  ctx.restore();

  // Order Code & Date row
  ctx.fillStyle = '#5b5880';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('ORDER TRACKING CODE', 96, 336);
  ctx.fillText('ISSUED DATE', 540, 336);

  ctx.fillStyle = '#ff3d81';
  ctx.font = '800 36px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(input.trackingCode || 'SD-ORDER', 96, 382);

  ctx.fillStyle = '#14123a';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(input.issuedDate || new Date().toLocaleDateString(), 540, 378);

  // Hairline divider
  ctx.strokeStyle = '#e5e1fa';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 422);
  ctx.lineTo(width - 96, 422);
  ctx.stroke();

  // Client & Service details
  ctx.fillStyle = '#5b5880';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('PREPARED FOR', 96, 474);

  ctx.fillStyle = '#14123a';
  ctx.font = '800 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(input.clientName || 'Valued Client', 96, 514);

  ctx.fillStyle = '#5b5880';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('DESIGN PACKAGE / SERVICE', 96, 578);

  ctx.fillStyle = '#14123a';
  ctx.font = '700 28px system-ui, -apple-system, sans-serif';
  wrapText(ctx, input.designType || 'Custom Graphic Design', 96, 618, 700, 36);

  // Amount & Payment summary box
  ctx.fillStyle = '#f4f1ff';
  drawRoundedRect(ctx, 96, 686, width - 192, 166, 24);
  ctx.fill();

  const amountDisplay = input.amount.trim()
    ? input.amount.trim().toUpperCase().startsWith('GH')
      ? input.amount.trim()
      : `GH₵${input.amount.trim()}`
    : 'Quote on WhatsApp';

  ctx.fillStyle = '#5b5880';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('TOTAL AMOUNT', 128, 734);
  ctx.fillText('DELIVERY TARGET', 510, 734);

  ctx.fillStyle = '#14123a';
  ctx.font = '800 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(amountDisplay, 128, 788);

  ctx.fillStyle = '#14123a';
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(input.eta || 'Within 24 hours', 510, 782);

  ctx.fillStyle = '#5b5880';
  ctx.font = '600 19px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `Payment method: ${input.paymentMethod || 'MTN MoMo'} · Includes up to 2 free revisions`,
    128,
    828,
  );

  // Payment Account Footer
  ctx.fillStyle = '#14123a';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Studio Payment Details', 96, 910);

  const primaryPay = SITE.payments[0];
  const secondaryPay = SITE.payments[1];
  const payLine = [
    primaryPay ? `${primaryPay.provider}: ${primaryPay.number}` : '',
    secondaryPay ? `${secondaryPay.provider}: ${secondaryPay.number}` : '',
  ]
    .filter(Boolean)
    .join('  ·  ');

  ctx.fillStyle = '#5b5880';
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(payLine, 96, 944);
  ctx.fillText(
    `Account Name: ${primaryPay?.accountName || 'Ali Sulemana'}  ·  Track live status on Smart Don Graphics`,
    96,
    976,
  );

  const link = document.createElement('a');
  link.download = `SmartDon-${input.paymentStatus === 'unpaid' ? 'Quote' : 'Receipt'}-${input.trackingCode || 'Order'}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
