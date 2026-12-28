export interface CustomPromoRule {
  code: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  label: string;
  expiresAtDate?: string;
  active: boolean;
}

export interface PromoEvaluation {
  valid: boolean;
  code: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  discountRate: number;
  label: string;
  expired?: boolean;
}

const STUDIO_COUPON_CODES = new Set(['SMARTDON10', 'VIP10', 'DONCLUB', 'LAUNCH10']);

export function normalizePromoCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 24);
}

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function evaluatePromoCode(
  raw: string,
  customCodes: CustomPromoRule[] = [],
): PromoEvaluation {
  const code = normalizePromoCode(raw);
  if (!code) {
    return {
      valid: false,
      code: '',
      discountType: 'percent',
      discountValue: 0,
      discountRate: 0,
      label: '',
    };
  }

  const matchedCustom = customCodes.find((c) => normalizePromoCode(c.code) === code && c.active);
  if (matchedCustom) {
    const todayKey = getTodayDateKey();
    if (matchedCustom.expiresAtDate && matchedCustom.expiresAtDate < todayKey) {
      return {
        valid: false,
        code,
        discountType: matchedCustom.discountType,
        discountValue: 0,
        discountRate: 0,
        label: 'This promo code has expired',
        expired: true,
      };
    }
    return {
      valid: true,
      code,
      discountType: matchedCustom.discountType,
      discountValue: matchedCustom.discountValue,
      discountRate: matchedCustom.discountType === 'percent' ? matchedCustom.discountValue / 100 : 0,
      label: matchedCustom.label || 'Studio Coupon',
    };
  }

  const isVipReferral = /^SDG-VIP-[A-Z0-9]{4,16}$/.test(code);
  const isStudioCoupon = STUDIO_COUPON_CODES.has(code);
  if (isVipReferral || isStudioCoupon) {
    return {
      valid: true,
      code,
      discountType: 'percent',
      discountValue: 10,
      discountRate: 0.1,
      label: isVipReferral ? '10% VIP Referral discount' : '10% Studio Promo discount',
    };
  }

  return {
    valid: false,
    code,
    discountType: 'percent',
    discountValue: 0,
    discountRate: 0,
    label: '',
  };
}

export function calculatePromoTotals(
  rawAmount: number,
  rawCode: string,
  customCodes: CustomPromoRule[] = [],
): {
  valid: boolean;
  code: string;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  label: string;
  discountSummary: string;
  expired?: boolean;
} {
  const evalRes = evaluatePromoCode(rawCode, customCodes);
  const validNum = Number.isFinite(rawAmount) && rawAmount > 0 ? rawAmount : 0;
  if (!evalRes.valid || validNum <= 0) {
    return {
      valid: evalRes.valid,
      code: evalRes.code,
      originalAmount: validNum,
      discountAmount: 0,
      finalAmount: validNum,
      label: evalRes.label,
      discountSummary: '',
      expired: evalRes.expired,
    };
  }

  const rawDiscount =
    evalRes.discountType === 'flat'
      ? Math.min(Math.max(0, validNum - 1), evalRes.discountValue)
      : Math.round(validNum * evalRes.discountRate);
  const discountAmount = Math.max(0, Number(rawDiscount.toFixed(2)));
  const finalAmount = Math.max(1, Number((validNum - discountAmount).toFixed(2)));
  const discountSummary =
    evalRes.discountType === 'flat'
      ? `-GH₵${evalRes.discountValue}`
      : `-${evalRes.discountValue}%`;

  return {
    valid: true,
    code: evalRes.code,
    originalAmount: validNum,
    discountAmount,
    finalAmount,
    label: evalRes.label,
    discountSummary,
  };
}

export type PaystackFeeType = 'percent' | 'flat';

export const DEFAULT_PAYSTACK_FEE = {
  feeEnabled: true,
  feeType: 'percent' as PaystackFeeType,
  feeValue: 2.5,
};

export function calculatePaystackProcessingFee(
  rawBaseAmount: number,
  setting?: {
    feeEnabled?: boolean;
    feeType?: PaystackFeeType;
    feeValue?: number;
  } | null,
): {
  feeEnabled: boolean;
  feeType: PaystackFeeType;
  feeValue: number;
  baseAmount: number;
  feeAmount: number;
  totalAmount: number;
  feeLabel: string;
} {
  const feeEnabled = setting?.feeEnabled ?? DEFAULT_PAYSTACK_FEE.feeEnabled;
  const feeType: PaystackFeeType =
    setting?.feeType === 'flat' ? 'flat' : DEFAULT_PAYSTACK_FEE.feeType;
  const rawFeeVal =
    typeof setting?.feeValue === 'number' && Number.isFinite(setting.feeValue)
      ? Math.max(0, Math.min(50, Number(setting.feeValue)))
      : DEFAULT_PAYSTACK_FEE.feeValue;
  const baseAmount =
    Number.isFinite(rawBaseAmount) && rawBaseAmount > 0
      ? Number(rawBaseAmount.toFixed(2))
      : 0;

  if (!feeEnabled || rawFeeVal <= 0 || baseAmount <= 0) {
    return {
      feeEnabled: false,
      feeType,
      feeValue: rawFeeVal,
      baseAmount,
      feeAmount: 0,
      totalAmount: baseAmount,
      feeLabel: '',
    };
  }

  const feeAmount =
    feeType === 'flat'
      ? Number(rawFeeVal.toFixed(2))
      : Math.max(0.5, Number(((baseAmount * rawFeeVal) / 100).toFixed(2)));
  const totalAmount = Number((baseAmount + feeAmount).toFixed(2));
  const feeLabel = feeType === 'flat' ? `GH₵${rawFeeVal} flat` : `${rawFeeVal}%`;

  return {
    feeEnabled: true,
    feeType,
    feeValue: rawFeeVal,
    baseAmount,
    feeAmount,
    totalAmount,
    feeLabel,
  };
}

export const EXPRESS_RUSH_FEE = 20;

export type CheckoutPaymentPlan = 'full' | 'deposit' | 'balance';

export function calculateCheckoutTotals(params: {
  rawAmount: number;
  promoCode?: string;
  customPromoCodes?: CustomPromoRule[];
  expressRush?: boolean;
  paymentPlan?: CheckoutPaymentPlan;
  paystackSetting?: {
    feeEnabled?: boolean;
    feeType?: PaystackFeeType;
    feeValue?: number;
  } | null;
}) {
  const promo = calculatePromoTotals(
    params.rawAmount,
    params.promoCode || '',
    params.customPromoCodes || [],
  );
  const baseAfterPromo = promo.valid ? promo.finalAmount : promo.originalAmount;
  const rushFee =
    baseAfterPromo > 0 && params.expressRush ? EXPRESS_RUSH_FEE : 0;
  const orderTotal =
    baseAfterPromo > 0 ? Number((baseAfterPromo + rushFee).toFixed(2)) : 0;
  const plan: CheckoutPaymentPlan = params.paymentPlan || 'full';

  const planDueAmount =
    orderTotal > 0 && (plan === 'deposit' || plan === 'balance')
      ? Math.max(1, Number((orderTotal * 0.5).toFixed(2)))
      : orderTotal;

  const fee = calculatePaystackProcessingFee(planDueAmount, params.paystackSetting);

  return {
    promo,
    baseAfterPromo,
    rushFee,
    orderTotal,
    plan,
    planDueAmount,
    fee,
    paystackTotal: fee.totalAmount,
  };
}
