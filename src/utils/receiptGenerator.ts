import QRCode from 'qrcode';
import { SITE } from '../data/siteData';
import { PaymentStatus } from '../services/studioStore';

export interface ReceiptCardInput {
  trackingCode: string;
  clientName: string;
  designType: string;
  amount: string;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  paymentRef?: string;
  discountNote?: string;
  eta: string;
  issuedDate?: string;
}

export interface InvoiceCardInput {
  trackingCode: string;
  clientName: string;
  designType: string;
  amount: string;
  eta: string;
  notes?: string;
  expressRush?: boolean;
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

function buildStudioQrUrl(trackingCode?: string): string {
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://smartdongraphics.com';
  const clean = (trackingCode || '').trim().toUpperCase();
  if (
    clean &&
    clean !== 'DIRECT-PAY' &&
    clean !== 'SD-QUOTE' &&
    clean !== 'SD-ORDER' &&
    /^[A-Z0-9-]{4,32}$/.test(clean)
  ) {
    return `${origin}/?track=${encodeURIComponent(clean)}#track-order`;
  }
  return `${origin}/`;
}

async function drawQrBadge(
  ctx: CanvasRenderingContext2D,
  url: string,
  x: number,
  y: number,
  size: number,
  caption: string,
): Promise<void> {
  try {
    const qrCanvas = document.createElement('canvas');
    await QRCode.toCanvas(qrCanvas, url, {
      width: size - 20,
      margin: 1,
      color: {
        dark: '#14123a',
        light: '#ffffff',
      },
    });

    ctx.fillStyle = '#ffffff';
    drawRoundedRect(ctx, x, y, size, size + 24, 16);
    ctx.fill();
    ctx.strokeStyle = '#d8d3f5';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.drawImage(qrCanvas, x + 10, y + 8, size - 20, size - 20);

    ctx.fillStyle = '#14123a';
    ctx.font = '800 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(caption, x + size / 2, y + size + 14);
    ctx.textAlign = 'left';
  } catch {
    ctx.textAlign = 'left';
  }
}

function parseNumericAmount(raw?: string | null): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/,/g, '');
  const match = cleaned.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const n = Number(match[1]);
  return Number.isFinite(n) && n > 0 ? n : null;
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

export function sanitizeReceiptProductName(
  raw?: string | null,
  fallback = 'Custom Graphic Design',
): string {
  const clean = (value: string) =>
    value
      .replace(/^\s*(requested\s+)?similar\s+(design|layout|style)?\s*(to|for)?\s*:?\s*/gi, '')
      .replace(/\bsimilar\s+(design|layout|style)\s*(to|for)?\s*:?\s*/gi, '')
      .replace(/\bsimilar\b/gi, '')
      .replace(/^[\s:–—-]+|[\s:–—-]+$/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

  const cleanedRaw = clean(raw || '');
  if (cleanedRaw) return cleanedRaw;
  const cleanedFallback = clean(fallback || '');
  return cleanedFallback || 'Custom Graphic Design';
}

export function formatReceiptAmount(raw?: string | null): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^(GH|GHS|\$|USD|£|GBP|€|EUR|₦|NGN)/i.test(trimmed)) {
    return trimmed;
  }
  return `GH₵${trimmed}`;
}

export function buildReceiptSummaryText(input: ReceiptCardInput): string {
  const productName = sanitizeReceiptProductName(input.designType);
  const statusLabel =
    input.paymentStatus === 'paid'
      ? 'Paid in full'
      : input.paymentStatus === 'deposit_paid'
        ? 'Deposit received'
        : 'Quote / Awaiting payment';
  const amountText = formatReceiptAmount(input.amount) || 'Confirmed on WhatsApp';

  return [
    `*Smart Don Graphics — ${input.paymentStatus === 'unpaid' ? 'Official Quote' : 'Payment Receipt'}*`,
    `Order Code: ${input.trackingCode}`,
    `Client: ${input.clientName}`,
    `Product / Service: ${productName}`,
    `Amount: ${amountText}${input.discountNote ? ` (${input.discountNote})` : ''}`,
    `Payment Status: ${statusLabel} (${input.paymentMethod || 'Paystack'})`,
    input.paymentRef ? `Reference: ${input.paymentRef}` : '',
    `Target Delivery: ${input.eta || 'Within 24 hours'}`,
    '',
    'Pay securely online via Paystack (MoMo, Visa, Mastercard, Apple Pay, or Bank) using your Order Tracker link.',
  ]
    .filter((line, idx) => line !== '' || idx === 7)
    .join('\n');
}

/**
 * Generates and downloads a branded Smart Don Graphics quote/payment receipt PNG
 * stamped with a scannable QR code back to the studio / live order tracker.
 */
export async function downloadBrandedReceiptCard(input: ReceiptCardInput): Promise<void> {
  const width = 900;
  const height = 1090;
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
  ctx.fillText('Smart Don Graphics', 184, 144);

  ctx.fillStyle = '#cfcbff';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Worldwide Studio · Tamale, GH · ${SITE.whatsappFormatted}`, 184, 184);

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
  wrapText(ctx, sanitizeReceiptProductName(input.designType), 96, 618, 700, 36);

  // Amount & Payment summary box
  ctx.fillStyle = '#f4f1ff';
  drawRoundedRect(ctx, 96, 678, width - 192, 184, 24);
  ctx.fill();

  const amountDisplay = formatReceiptAmount(input.amount) || 'Quote on WhatsApp';

  ctx.fillStyle = '#5b5880';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('TOTAL AMOUNT', 128, 720);
  ctx.fillText('DELIVERY TARGET', 510, 720);

  ctx.fillStyle = '#14123a';
  ctx.font = '800 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(amountDisplay, 128, 772);

  ctx.fillStyle = '#14123a';
  ctx.font = '700 24px system-ui, -apple-system, sans-serif';
  ctx.fillText(input.eta || 'Within 24 hours', 510, 766);

  ctx.fillStyle = '#5b5880';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  const methodSummary = `Method: ${input.paymentMethod || 'Paystack'}${input.discountNote ? ` · ${input.discountNote}` : ' · Up to 2 free revisions'}`;
  ctx.fillText(methodSummary.slice(0, 68), 128, 810);

  if (input.paymentRef) {
    ctx.fillStyle = '#17893f';
    ctx.font = '700 17px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(`Verified Ref: ${input.paymentRef.slice(0, 56)}`, 128, 840);
  }

  // Payment Channels Footer (left column) + Scannable QR Code (right column)
  ctx.fillStyle = '#14123a';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('Paystack Verified Checkout', 96, 912);

  ctx.fillStyle = '#5b5880';
  ctx.font = '600 19px system-ui, -apple-system, sans-serif';
  ctx.fillText('MTN / Telecel / AT Mobile Money & Bank', 96, 946);
  ctx.fillText('Visa · Mastercard · Apple Pay Worldwide', 96, 976);
  ctx.fillText(`WhatsApp Support: ${SITE.whatsappFormatted}`, 96, 1006);

  const qrUrl = buildStudioQrUrl(input.trackingCode);
  const qrCaption =
    input.trackingCode && input.trackingCode !== 'DIRECT-PAY' && input.trackingCode !== 'SD-QUOTE'
      ? 'SCAN TO TRACK'
      : 'SCAN TO BOOK';
  await drawQrBadge(ctx, qrUrl, width - 226, 876, 130, qrCaption);

  const link = document.createElement('a');
  link.download = `SmartDon-${input.paymentStatus === 'unpaid' ? 'Quote' : 'Receipt'}-${input.trackingCode || 'Order'}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

/**
 * Generates and downloads a 1-tap Branded Studio Invoice / Deposit Request PNG
 * formatted for WhatsApp sharing with 50% Deposit vs Full Balance + Scannable QR code.
 */
export async function downloadBrandedInvoiceCard(input: InvoiceCardInput): Promise<void> {
  const width = 900;
  const height = 1140;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#f4f1ff';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#ffffff';
  drawRoundedRect(ctx, 44, 44, width - 88, height - 88, 36);
  ctx.fill();
  ctx.strokeStyle = '#d8d3f5';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Header band
  ctx.save();
  drawRoundedRect(ctx, 44, 44, width - 88, 224, 36);
  ctx.clip();
  ctx.fillStyle = '#14123a';
  ctx.fillRect(44, 44, width - 88, 224);

  ctx.strokeStyle = '#ffb400';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(124, 152, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#09A5DB';
  ctx.beginPath();
  ctx.arc(124, 152, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 36px system-ui, -apple-system, sans-serif';
  ctx.fillText('Smart Don Graphics', 184, 144);

  ctx.fillStyle = '#cfcbff';
  ctx.font = '600 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Official Client Invoice · WhatsApp ${SITE.whatsappFormatted}`, 184, 184);

  ctx.fillStyle = '#ffb400';
  drawRoundedRect(ctx, 94, 214, 300, 40, 20);
  ctx.fill();
  ctx.fillStyle = '#14123a';
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('INVOICE & PAYMENT SLIP', 118, 240);
  ctx.restore();

  // Order code & Issued date
  ctx.fillStyle = '#5b5880';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('ORDER TRACKING CODE', 96, 332);
  ctx.fillText('INVOICE DATE', 540, 332);

  ctx.fillStyle = '#ff3d81';
  ctx.font = '800 36px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(input.trackingCode || 'SD-QUOTE', 96, 378);

  ctx.fillStyle = '#14123a';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  ctx.fillText(input.issuedDate || new Date().toLocaleDateString(), 540, 374);

  ctx.strokeStyle = '#e5e1fa';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(96, 418);
  ctx.lineTo(width - 96, 418);
  ctx.stroke();

  // Client + Service
  ctx.fillStyle = '#5b5880';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('BILLED TO', 96, 466);

  ctx.fillStyle = '#14123a';
  ctx.font = '800 30px system-ui, -apple-system, sans-serif';
  ctx.fillText(input.clientName || 'Valued Client', 96, 506);

  ctx.fillStyle = '#5b5880';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('DESIGN BRIEF / PACKAGE', 96, 566);

  ctx.fillStyle = '#14123a';
  ctx.font = '700 26px system-ui, -apple-system, sans-serif';
  wrapText(
    ctx,
    `${sanitizeReceiptProductName(input.designType)}${input.expressRush ? ' · Express Same-Day Rush' : ''}`,
    96,
    604,
    700,
    34,
  );

  // Payment breakdown card (Total / 50% Deposit / Balance on Delivery)
  const numeric = parseNumericAmount(input.amount);
  const fullDisplay = formatReceiptAmount(input.amount) || 'Confirm on WhatsApp';
  const halfDisplay = numeric
    ? `GH₵${Number((numeric * 0.5).toFixed(2))}`
    : '50% of Quote';

  ctx.fillStyle = '#14123a';
  drawRoundedRect(ctx, 96, 666, width - 192, 224, 24);
  ctx.fill();

  ctx.fillStyle = '#ffb400';
  ctx.font = '700 16px system-ui, -apple-system, sans-serif';
  ctx.fillText('TOTAL DESIGN FEE', 130, 710);
  ctx.fillText('50% DEPOSIT TO START', 465, 710);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(fullDisplay, 130, 762);

  ctx.fillStyle = '#7ef0a8';
  ctx.font = '800 42px system-ui, -apple-system, sans-serif';
  ctx.fillText(halfDisplay, 465, 762);

  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(130, 792);
  ctx.lineTo(width - 130, 792);
  ctx.stroke();

  ctx.fillStyle = '#e6e3ff';
  ctx.font = '600 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(
    `Remaining 50% balance (${halfDisplay}) unlocks your clean, unwatermarked final files.`,
    130,
    830,
  );
  ctx.fillStyle = '#cfcbff';
  ctx.fillText(
    `Target Delivery: ${input.eta || 'Within 24 hours'}  ·  Includes up to 2 free revisions`,
    130,
    862,
  );

  // Payment Channels + Scannable QR Code
  ctx.fillStyle = '#14123a';
  ctx.font = '800 20px system-ui, -apple-system, sans-serif';
  ctx.fillText('How to Pay via Paystack', 96, 940);

  ctx.fillStyle = '#5b5880';
  ctx.font = '600 19px system-ui, -apple-system, sans-serif';
  ctx.fillText('1. Scan QR code or open your Order Tracker link', 96, 974);
  ctx.fillText('2. Choose Full Payment or 50% Deposit to start', 96, 1004);
  ctx.fillStyle = '#09A5DB';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('Pay with MoMo, Visa, Mastercard, Apple Pay or Bank', 96, 1038);

  const qrUrl = buildStudioQrUrl(input.trackingCode);
  await drawQrBadge(ctx, qrUrl, width - 226, 916, 130, 'SCAN TO PAY');

  const link = document.createElement('a');
  link.download = `SmartDon-Invoice-${input.trackingCode || 'Quote'}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export interface ProformaInvoiceInput {
  quoteNumber: string;
  clientName: string;
  companyName?: string;
  clientEmail?: string;
  clientCountry?: string;
  designType: string;
  quantity: number;
  sizeSpec?: string;
  fulfillment: string;
  turnaround: string;
  addons: string[];
  currency: 'GHS' | 'USD' | 'EUR' | 'GBP';
  ghsSubtotal: number;
  ghsDiscount: number;
  ghsTotal: number;
  convertedTotalLabel?: string | null;
  convertedDepositLabel?: string | null;
  promoCode?: string;
  issuedDate?: string;
}

export async function downloadProformaInvoiceCard(
  input: ProformaInvoiceInput,
): Promise<void> {
  const width = 920;
  const height = 1140;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Clean light editorial paper background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);

  // Header band
  ctx.fillStyle = '#14123a';
  ctx.fillRect(0, 0, width, 180);
  ctx.fillStyle = '#ffb400';
  ctx.fillRect(0, 174, width, 6);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px system-ui, -apple-system, sans-serif';
  ctx.fillText('SMART DON GRAPHICS', 64, 78);

  ctx.fillStyle = '#ffb400';
  ctx.font = '700 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('OFFICIAL PROFORMA INVOICE / QUOTE', 64, 112);

  ctx.fillStyle = '#cfcbff';
  ctx.font = '500 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Tamale, Ghana · Serving Clients Worldwide · ${SITE.whatsappFormatted}`, 64, 144);

  // Right quote meta
  const dateLabel =
    input.issuedDate ||
    new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffb400';
  ctx.font = '700 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(`QUOTE #${input.quoteNumber}`, width - 64, 78);
  ctx.fillStyle = '#ffffff';
  ctx.font = '600 16px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Issued: ${dateLabel}`, width - 64, 108);
  ctx.fillStyle = '#7ef0a8';
  ctx.font = '600 14px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Valid for 14 days · Currency: ${input.currency}`, width - 64, 138);
  ctx.textAlign = 'left';

  // Bill To block
  ctx.fillStyle = '#f4f1ff';
  drawRoundedRect(ctx, 64, 214, width - 128, 128, 18);
  ctx.fill();

  ctx.fillStyle = '#ff3d81';
  ctx.font = '700 13px system-ui, -apple-system, sans-serif';
  ctx.fillText('PREPARED FOR', 92, 248);

  ctx.fillStyle = '#14123a';
  ctx.font = '800 22px system-ui, -apple-system, sans-serif';
  const billTitle = [input.companyName?.trim(), input.clientName.trim() || 'Valued Client']
    .filter(Boolean)
    .join(' — ');
  ctx.fillText(billTitle.slice(0, 62), 92, 282);

  ctx.fillStyle = '#5b5880';
  ctx.font = '500 16px system-ui, -apple-system, sans-serif';
  const billMeta = [input.clientEmail?.trim(), input.clientCountry?.trim()]
    .filter(Boolean)
    .join('  ·  ');
  ctx.fillText(billMeta || 'International / Remote Design Client', 92, 314);

  // Itemized specs card
  ctx.strokeStyle = '#d8d3f5';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 64, 370, width - 128, 290, 18);
  ctx.stroke();

  ctx.fillStyle = '#14123a';
  ctx.font = '800 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('PROJECT SPECIFICATION', 92, 410);

  const rows: Array<[string, string]> = [
    ['Design Service', `${input.designType} (×${input.quantity})`],
    ['Print / Digital Size', input.sizeSpec || 'Standard Digital + Print-Ready'],
    ['Fulfillment', input.fulfillment],
    ['Turnaround', input.turnaround],
    ['Deliverables', input.addons.length > 0 ? input.addons.join(', ') : 'HD PNG/JPG files'],
  ];

  let y = 452;
  for (const [k, v] of rows) {
    ctx.fillStyle = '#5b5880';
    ctx.font = '600 15px system-ui, -apple-system, sans-serif';
    ctx.fillText(k, 92, y);

    ctx.fillStyle = '#14123a';
    ctx.font = '700 15px system-ui, -apple-system, sans-serif';
    wrapText(ctx, v.slice(0, 96), 290, y, width - 380, 20);
    y += 42;
  }

  // Totals box
  ctx.fillStyle = '#14123a';
  drawRoundedRect(ctx, 64, 692, width - 128, 210, 20);
  ctx.fill();

  ctx.fillStyle = '#cfcbff';
  ctx.font = '600 15px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Subtotal: GH₵${input.ghsSubtotal.toFixed(2)}`, 96, 736);
  if (input.ghsDiscount > 0) {
    ctx.fillStyle = '#ffb400';
    ctx.fillText(
      `Promo (${input.promoCode || 'DISCOUNT'}): −GH₵${input.ghsDiscount.toFixed(2)}`,
      360,
      736,
    );
  }

  const depositGhs = Number((input.ghsTotal * 0.5).toFixed(2));
  ctx.fillStyle = '#ffb400';
  ctx.font = '700 14px system-ui, -apple-system, sans-serif';
  ctx.fillText('TOTAL AMOUNT DUE', 96, 782);
  ctx.fillText('50% DEPOSIT TO START', 468, 782);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 36px system-ui, -apple-system, sans-serif';
  ctx.fillText(`GH₵${input.ghsTotal.toFixed(2)}`, 96, 826);

  ctx.fillStyle = '#7ef0a8';
  ctx.font = '800 36px system-ui, -apple-system, sans-serif';
  ctx.fillText(`GH₵${depositGhs.toFixed(2)}`, 468, 826);

  if (input.convertedTotalLabel) {
    ctx.fillStyle = '#e6e3ff';
    ctx.font = '600 17px system-ui, -apple-system, sans-serif';
    ctx.fillText(input.convertedTotalLabel, 96, 862);
  }
  if (input.convertedDepositLabel) {
    ctx.fillStyle = '#b9ffd3';
    ctx.font = '600 17px system-ui, -apple-system, sans-serif';
    ctx.fillText(input.convertedDepositLabel, 468, 862);
  }

  // Footer payment instructions + QR code
  ctx.fillStyle = '#14123a';
  ctx.font = '800 18px system-ui, -apple-system, sans-serif';
  ctx.fillText('International & Local Payment Options', 64, 954);

  ctx.fillStyle = '#5b5880';
  ctx.font = '500 15px system-ui, -apple-system, sans-serif';
  ctx.fillText('• Online Checkout: Paystack (Visa, Mastercard, Apple Pay, MTN/Telecel MoMo)', 64, 988);
  ctx.fillText('• Global Transfers: Wise, WorldRemit, Remitly, or Bank Transfer on request', 64, 1016);
  ctx.fillText('• Remaining 50% balance unlocks unwatermarked final files & print-ready PDF', 64, 1044);
  ctx.fillStyle = '#3a36ff';
  ctx.font = '700 14px system-ui, -apple-system, sans-serif';
  ctx.fillText('Includes up to 2 free revisions · Contact Smart Don on WhatsApp to confirm', 64, 1076);

  const qrUrl = buildStudioQrUrl(input.quoteNumber);
  await drawQrBadge(ctx, qrUrl, width - 190, 934, 126, 'SCAN QUOTE');

  const link = document.createElement('a');
  link.download = `SmartDon-Proforma-${input.quoteNumber}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

