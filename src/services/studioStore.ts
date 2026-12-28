import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { BriefData, PortfolioCategory, PriceItem } from '../data/siteData';

export type InquiryStatus = 'new' | 'in_progress' | 'completed' | 'archived';

export type OrderStage = 'received' | 'drafting' | 'review' | 'revisions' | 'ready';

export type ProofStatus = 'none' | 'pending_review' | 'revision_requested' | 'approved';

export type PaymentStatus = 'unpaid' | 'deposit_paid' | 'paid';

export interface StudioInquiry extends BriefData {
  id: string;
  status: InquiryStatus;
  notes?: string;
  trackingCode?: string;
  createdAtMs: number;
}

export interface ProofPin {
  id: number;
  x: number;
  y: number;
  note: string;
}

export interface OrderTrackDoc {
  trackingCode: string;
  firstName: string;
  designType: string;
  stage: OrderStage;
  statusNote: string;
  eta: string;
  proofImageUrl: string;
  finalFileUrl: string;
  proofStatus: ProofStatus;
  clientFeedback: string;
  proofPins: ProofPin[];
  revisionsUsed: number;
  receiptAmount: string;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
  paymentRef: string;
  updatedAtMs: number;
}

export interface CustomPortfolioDoc {
  id: string;
  title: string;
  cat: Exclude<PortfolioCategory, 'All'>;
  imageUrl: string;
  hidden: boolean;
  createdAtMs: number;
}

export interface CustomPricingDoc extends PriceItem {
  id: string;
  sortOrder: number;
}

export interface PromoDealDoc {
  id: string;
  title: string;
  savingsLabel: string;
  bundlePrice: string;
  regularPrice: string;
  description: string;
  active: boolean;
  sortOrder: number;
}

export interface PromoBannerSetting {
  enabled: boolean;
  headline: string;
  ctaLabel: string;
  targetHref: string;
}

export type AvailabilityMode = 'open_rush' | 'standard_24h' | 'busy' | 'closed';

export interface StudioAvailabilitySetting {
  mode: AvailabilityMode;
  message: string;
}

export interface PaystackSetting {
  enabled: boolean;
  checkoutUrl: string;
  label: string;
  feeEnabled?: boolean;
  feeType?: 'percent' | 'flat';
  feeValue?: number;
}

export const AVAILABILITY_PRESETS: Record<
  AvailabilityMode,
  { label: string; defaultMessage: string; dotColor: string }
> = {
  open_rush: {
    label: 'Open · Same-day rush',
    defaultMessage: 'Open today · Taking same-day rush & 24h design orders',
    dotColor: '#1faa59',
  },
  standard_24h: {
    label: 'Open · 24h turnaround',
    defaultMessage: 'Open · Standard 24-hour design delivery',
    dotColor: '#ffb400',
  },
  busy: {
    label: 'Busy queue (24–48h)',
    defaultMessage: 'High volume today · New briefs delivered within 24–48 hrs',
    dotColor: '#ff7a00',
  },
  closed: {
    label: 'Break / Away',
    defaultMessage: 'Away briefly · Leave your brief & Smart Don will reply next',
    dotColor: '#ff3d81',
  },
};

function makeDocId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function generateTrackingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 5; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SD-${suffix}`;
}

export function sanitizeTrackingCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 32);
}

function tsToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  return Date.now();
}

export function sanitizeProofPins(raw: unknown): ProofPin[] {
  if (!Array.isArray(raw)) return [];
  const pins: ProofPin[] = [];
  for (let i = 0; i < raw.length && pins.length < 8; i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rawNote = typeof obj.note === 'string' ? obj.note.trim().slice(0, 160) : '';
    const xVal = Number(obj.x);
    const yVal = Number(obj.y);
    const idVal = Number(obj.id);
    if (!rawNote || !Number.isFinite(xVal) || !Number.isFinite(yVal)) continue;
    pins.push({
      id: Number.isInteger(idVal) && idVal >= 1 && idVal <= 20 ? idVal : pins.length + 1,
      x: Math.max(0, Math.min(100, Number(xVal.toFixed(1)))),
      y: Math.max(0, Math.min(100, Number(yVal.toFixed(1)))),
      note: rawNote,
    });
  }
  return pins;
}

export async function submitInquiryToStudio(
  brief: BriefData,
  preassignedTrackingCode?: string,
): Promise<{ id: string; trackingCode: string }> {
  const id = makeDocId('inq');
  const trackingCode =
    (preassignedTrackingCode && sanitizeTrackingCode(preassignedTrackingCode)) ||
    generateTrackingCode();
  const path = `inquiries/${id}`;

  const cleanName = (brief.name || 'Website Guest').trim().slice(0, 120);
  const firstName = (cleanName.split(/\s+/)[0] || 'Client').slice(0, 60);
  const cleanType = (brief.type || 'Custom Design').trim().slice(0, 120);
  const rawPhone = (brief.phone || 'Not provided').trim().slice(0, 60);
  const cleanPhone = rawPhone.length >= 5 ? rawPhone : `${rawPhone} (WhatsApp)`.slice(0, 60);

  const inquiryPayload: Record<string, unknown> = {
    name: cleanName,
    type: cleanType,
    phone: cleanPhone,
    status: 'new',
    notes: '',
    trackingCode,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (brief.occasion?.trim()) inquiryPayload.occasion = brief.occasion.trim().slice(0, 300);
  if (brief.text?.trim()) inquiryPayload.text = brief.text.trim().slice(0, 1000);
  if (brief.style?.trim()) inquiryPayload.style = brief.style.trim().slice(0, 300);
  if (brief.assets?.trim()) inquiryPayload.assets = brief.assets.trim().slice(0, 160);
  if (brief.size?.trim()) inquiryPayload.size = brief.size.trim().slice(0, 160);
  if (brief.deadline?.trim()) inquiryPayload.deadline = brief.deadline.trim().slice(0, 120);
  const cleanClientPhoto = sanitizeProfilePhoto(brief.clientPhotoUrl);
  if (cleanClientPhoto) inquiryPayload.clientPhotoUrl = cleanClientPhoto;

  const trackPayload = {
    trackingCode,
    firstName,
    designType: cleanType,
    stage: 'received' as OrderStage,
    statusNote: 'Brief received. Smart Don will confirm details on WhatsApp.',
    eta: brief.deadline?.trim().slice(0, 80) || 'Within 24 hours',
    proofImageUrl: '',
    finalFileUrl: '',
    proofStatus: 'none' as ProofStatus,
    clientFeedback: '',
    proofPins: [] as ProofPin[],
    revisionsUsed: 0,
    receiptAmount: '',
    paymentStatus: 'unpaid' as PaymentStatus,
    paymentMethod: 'Paystack',
    paymentRef: '',
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'inquiries', id), inquiryPayload);
    batch.set(doc(db, 'orderTracks', trackingCode), trackPayload);
    await batch.commit();

    void sendOwnerSmsAlert({
      orderCode: trackingCode,
      clientName: cleanName,
      designType: cleanType,
      phone: cleanPhone,
    });

    return { id, trackingCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function lookupOrderTrack(rawCode: string): Promise<OrderTrackDoc | null> {
  const code = sanitizeTrackingCode(rawCode);
  if (code.length < 4) return null;
  const path = `orderTracks/${code}`;
  try {
    const snap = await getDoc(doc(db, 'orderTracks', code));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      trackingCode: String(data.trackingCode || code),
      firstName: String(data.firstName || 'Client'),
      designType: String(data.designType || 'Custom Design'),
      stage: (data.stage as OrderStage) || 'received',
      statusNote: typeof data.statusNote === 'string' ? data.statusNote : '',
      eta: typeof data.eta === 'string' ? data.eta : '',
      proofImageUrl: typeof data.proofImageUrl === 'string' ? data.proofImageUrl : '',
      finalFileUrl: typeof data.finalFileUrl === 'string' ? data.finalFileUrl : '',
      proofStatus: (data.proofStatus as ProofStatus) || 'none',
      clientFeedback: typeof data.clientFeedback === 'string' ? data.clientFeedback : '',
      proofPins: sanitizeProofPins(data.proofPins),
      revisionsUsed: typeof data.revisionsUsed === 'number' ? data.revisionsUsed : 0,
      receiptAmount: typeof data.receiptAmount === 'string' ? data.receiptAmount : '',
      paymentStatus: (data.paymentStatus as PaymentStatus) || 'unpaid',
      paymentMethod: typeof data.paymentMethod === 'string' ? data.paymentMethod : 'Paystack',
      paymentRef: typeof data.paymentRef === 'string' ? data.paymentRef : '',
      updatedAtMs: tsToMs(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncOrderTrack(input: {
  trackingCode: string;
  firstName: string;
  designType: string;
  stage: OrderStage;
  statusNote: string;
  eta: string;
  proofImageUrl?: string;
  finalFileUrl?: string;
  proofStatus?: ProofStatus;
  revisionsUsed?: number;
  receiptAmount?: string;
  paymentStatus?: PaymentStatus;
  paymentMethod?: string;
  paymentRef?: string;
  inquiryId?: string;
}): Promise<string> {
  const code = sanitizeTrackingCode(input.trackingCode) || generateTrackingCode();
  const trackPath = `orderTracks/${code}`;

  const cleanProofUrl = (input.proofImageUrl ?? '').trim().slice(0, 250000);
  const cleanFinalUrl = (input.finalFileUrl ?? '').trim().slice(0, 250000);
  const resolvedProofStatus: ProofStatus =
    input.proofStatus ?? (cleanProofUrl ? 'pending_review' : 'none');

  const payload = {
    trackingCode: code,
    firstName: (input.firstName.trim() || 'Client').slice(0, 60),
    designType: (input.designType.trim() || 'Custom Design').slice(0, 120),
    stage: input.stage,
    statusNote: input.statusNote.trim().slice(0, 240),
    eta: input.eta.trim().slice(0, 80),
    proofImageUrl: cleanProofUrl,
    finalFileUrl: cleanFinalUrl,
    proofStatus: resolvedProofStatus,
    clientFeedback: '',
    proofPins: [] as ProofPin[],
    revisionsUsed: Math.max(0, Math.min(2, Math.round(input.revisionsUsed ?? 0))),
    receiptAmount: (input.receiptAmount ?? '').trim().slice(0, 40),
    paymentStatus: input.paymentStatus ?? 'unpaid',
    paymentMethod: (input.paymentMethod ?? 'Paystack').trim().slice(0, 60),
    paymentRef: (input.paymentRef ?? '').trim().slice(0, 120),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(doc(db, 'orderTracks', code));
    if (existing.exists()) {
      const existingData = existing.data();
      const preserveFeedback =
        typeof existingData.clientFeedback === 'string' && resolvedProofStatus !== 'pending_review'
          ? existingData.clientFeedback
          : '';
      const uploadedNewProof =
        Boolean(cleanProofUrl) &&
        typeof existingData.proofImageUrl === 'string' &&
        existingData.proofImageUrl !== cleanProofUrl;
      const preservedPins =
        resolvedProofStatus === 'pending_review' && uploadedNewProof
          ? ([] as ProofPin[])
          : sanitizeProofPins(existingData.proofPins);
      await updateDoc(doc(db, 'orderTracks', code), {
        firstName: payload.firstName,
        designType: payload.designType,
        stage: payload.stage,
        statusNote: payload.statusNote,
        eta: payload.eta,
        proofImageUrl: payload.proofImageUrl,
        finalFileUrl: payload.finalFileUrl,
        proofStatus: payload.proofStatus,
        clientFeedback: preserveFeedback.slice(0, 400),
        proofPins: preservedPins,
        revisionsUsed:
          typeof input.revisionsUsed === 'number'
            ? payload.revisionsUsed
            : typeof existingData.revisionsUsed === 'number'
              ? existingData.revisionsUsed
              : 0,
        receiptAmount: payload.receiptAmount,
        paymentStatus: payload.paymentStatus,
        paymentMethod: payload.paymentMethod,
        paymentRef:
          input.paymentRef !== undefined
            ? payload.paymentRef
            : typeof existingData.paymentRef === 'string'
              ? existingData.paymentRef.slice(0, 120)
              : '',
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'orderTracks', code), payload);
    }

    if (input.inquiryId) {
      const mappedStatus: InquiryStatus =
        input.stage === 'ready'
          ? 'completed'
          : input.stage === 'received'
            ? 'new'
            : 'in_progress';
      await updateDoc(doc(db, 'inquiries', input.inquiryId), {
        trackingCode: code,
        status: mappedStatus,
        updatedAt: serverTimestamp(),
      });
    }
    return code;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, trackPath);
  }
}

export async function submitClientProofDecision(input: {
  trackingCode: string;
  decision: 'approved' | 'revision_requested';
  currentRevisionsUsed: number;
  feedback?: string;
  proofPins?: ProofPin[];
}): Promise<void> {
  const code = sanitizeTrackingCode(input.trackingCode);
  const path = `orderTracks/${code}`;
  try {
    if (input.decision === 'approved') {
      await updateDoc(doc(db, 'orderTracks', code), {
        proofStatus: 'approved',
        stage: 'ready',
        revisionsUsed: Math.max(0, Math.min(2, input.currentRevisionsUsed)),
        clientFeedback: (input.feedback ?? 'Approved!').trim().slice(0, 400),
        updatedAt: serverTimestamp(),
      });
    } else {
      const nextRev = Math.min(2, Math.max(0, input.currentRevisionsUsed) + 1);
      const cleanPins = sanitizeProofPins(input.proofPins);
      const pinSummary = cleanPins.map((p) => `#${p.id}: ${p.note}`).join(' · ');
      const typedFeedback = (input.feedback ?? '').trim();
      const combinedFeedback = (
        typedFeedback && pinSummary
          ? `${typedFeedback} (${pinSummary})`
          : typedFeedback || pinSummary
      )
        .trim()
        .slice(0, 400);
      if (combinedFeedback.length < 3) {
        throw new Error('Please tap on the draft to drop a pin or describe the edit you want.');
      }
      await updateDoc(doc(db, 'orderTracks', code), {
        proofStatus: 'revision_requested',
        stage: 'revisions',
        revisionsUsed: nextRev,
        clientFeedback: combinedFeedback,
        proofPins: cleanPins,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function submitClientPaymentClaim(input: {
  trackingCode: string;
  paymentRef: string;
}): Promise<void> {
  const code = sanitizeTrackingCode(input.trackingCode);
  const path = `orderTracks/${code}`;
  const cleanRef = input.paymentRef.trim().slice(0, 120);
  if (cleanRef.length < 3) {
    throw new Error('Please enter your MoMo, transfer, or Remitly ID and sender name (at least 3 characters).');
  }
  try {
    await updateDoc(doc(db, 'orderTracks', code), {
      paymentRef: cleanRef,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchStudioInquiries(): Promise<StudioInquiry[]> {
  const path = 'inquiries';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        name: String(data.name || ''),
        type: String(data.type || ''),
        occasion: typeof data.occasion === 'string' ? data.occasion : '',
        text: typeof data.text === 'string' ? data.text : '',
        style: typeof data.style === 'string' ? data.style : '',
        assets: typeof data.assets === 'string' ? data.assets : '',
        size: typeof data.size === 'string' ? data.size : '',
        deadline: typeof data.deadline === 'string' ? data.deadline : '',
        phone: String(data.phone || ''),
        clientPhotoUrl: typeof data.clientPhotoUrl === 'string' ? data.clientPhotoUrl : '',
        status: (data.status as InquiryStatus) || 'new',
        notes: typeof data.notes === 'string' ? data.notes : '',
        trackingCode: typeof data.trackingCode === 'string' ? data.trackingCode : '',
        createdAtMs: tsToMs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAdminOrderTracksMap(): Promise<Record<string, OrderTrackDoc>> {
  const path = 'orderTracks';
  try {
    const q = query(
      collection(db, path),
      orderBy('updatedAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    const map: Record<string, OrderTrackDoc> = {};
    for (const d of snap.docs) {
      const data = d.data();
      const code = String(data.trackingCode || d.id);
      map[code] = {
        trackingCode: code,
        firstName: String(data.firstName || 'Client'),
        designType: String(data.designType || 'Custom Design'),
        stage: (data.stage as OrderStage) || 'received',
        statusNote: typeof data.statusNote === 'string' ? data.statusNote : '',
        eta: typeof data.eta === 'string' ? data.eta : '',
        proofImageUrl: typeof data.proofImageUrl === 'string' ? data.proofImageUrl : '',
        finalFileUrl: typeof data.finalFileUrl === 'string' ? data.finalFileUrl : '',
        proofStatus: (data.proofStatus as ProofStatus) || 'none',
        clientFeedback: typeof data.clientFeedback === 'string' ? data.clientFeedback : '',
        proofPins: sanitizeProofPins(data.proofPins),
        revisionsUsed: typeof data.revisionsUsed === 'number' ? data.revisionsUsed : 0,
        receiptAmount: typeof data.receiptAmount === 'string' ? data.receiptAmount : '',
        paymentStatus: (data.paymentStatus as PaymentStatus) || 'unpaid',
        paymentMethod: typeof data.paymentMethod === 'string' ? data.paymentMethod : 'Paystack',
        paymentRef: typeof data.paymentRef === 'string' ? data.paymentRef : '',
        updatedAtMs: tsToMs(data.updatedAt),
      };
    }
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateInquiryRecord(
  id: string,
  status: InquiryStatus,
  notes: string,
): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await updateDoc(doc(db, 'inquiries', id), {
      status,
      notes: notes.trim().slice(0, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiryRecord(id: string): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await deleteDoc(doc(db, 'inquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCustomPortfolioItems(): Promise<CustomPortfolioDoc[]> {
  const path = 'portfolioItems';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || 'Untitled Design'),
        cat: (data.cat as Exclude<PortfolioCategory, 'All'>) || 'Logos',
        imageUrl: String(data.imageUrl || ''),
        hidden: Boolean(data.hidden),
        createdAtMs: tsToMs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function addCustomPortfolioItem(input: {
  title: string;
  cat: Exclude<PortfolioCategory, 'All'>;
  imageUrl: string;
}): Promise<void> {
  const id = makeDocId('art');
  const path = `portfolioItems/${id}`;
  try {
    await setDoc(doc(db, 'portfolioItems', id), {
      title: input.title.trim().slice(0, 120),
      cat: input.cat,
      imageUrl: input.imageUrl.trim().slice(0, 250000),
      hidden: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function togglePortfolioItemVisibility(
  id: string,
  hidden: boolean,
): Promise<void> {
  const path = `portfolioItems/${id}`;
  try {
    await updateDoc(doc(db, 'portfolioItems', id), {
      hidden,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCustomPortfolioItem(id: string): Promise<void> {
  const path = `portfolioItems/${id}`;
  try {
    await deleteDoc(doc(db, 'portfolioItems', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchCustomPricingItems(): Promise<CustomPricingDoc[]> {
  const path = 'pricingItems';
  try {
    const q = query(
      collection(db, path),
      orderBy('sortOrder', 'asc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        service: String(data.service || ''),
        price: String(data.price || ''),
        isNumeric: Boolean(data.isNumeric),
        description: String(data.description || ''),
        sortOrder: Number(data.sortOrder ?? 0),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertPricingItem(input: CustomPricingDoc): Promise<void> {
  const id = input.id || makeDocId('price');
  const path = `pricingItems/${id}`;
  try {
    await setDoc(doc(db, 'pricingItems', id), {
      service: input.service.trim().slice(0, 120),
      price: input.price.trim().slice(0, 40),
      isNumeric: /^\d+(\.\d+)?$/.test(input.price.trim()),
      description: input.description.trim().slice(0, 300),
      sortOrder: Math.max(0, Math.min(100, Math.round(input.sortOrder))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePricingItem(id: string): Promise<void> {
  const path = `pricingItems/${id}`;
  try {
    await deleteDoc(doc(db, 'pricingItems', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPromoDeals(): Promise<PromoDealDoc[]> {
  try {
    const q = query(
      collection(db, 'promoDeals'),
      orderBy('sortOrder', 'asc'),
      limit(12),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title || ''),
        savingsLabel: typeof data.savingsLabel === 'string' ? data.savingsLabel : '',
        bundlePrice: String(data.bundlePrice || ''),
        regularPrice: typeof data.regularPrice === 'string' ? data.regularPrice : '',
        description: String(data.description || ''),
        active: Boolean(data.active),
        sortOrder: Number(data.sortOrder ?? 0),
      };
    });
  } catch {
    return [];
  }
}

export async function upsertPromoDeal(input: PromoDealDoc): Promise<void> {
  const id = input.id || makeDocId('promo');
  const path = `promoDeals/${id}`;
  try {
    await setDoc(doc(db, 'promoDeals', id), {
      title: input.title.trim().slice(0, 120),
      savingsLabel: input.savingsLabel.trim().slice(0, 40),
      bundlePrice: input.bundlePrice.trim().slice(0, 40),
      regularPrice: input.regularPrice.trim().slice(0, 40),
      description: input.description.trim().slice(0, 300),
      active: Boolean(input.active),
      sortOrder: Math.max(0, Math.min(100, Math.round(input.sortOrder))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePromoDeal(id: string): Promise<void> {
  const path = `promoDeals/${id}`;
  try {
    await deleteDoc(doc(db, 'promoDeals', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchPromoBannerSetting(): Promise<PromoBannerSetting | null> {
  try {
    const snap = await getDoc(doc(db, 'studioSettings', 'promoBanner'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      enabled: Boolean(data.enabled),
      headline: String(data.headline || ''),
      ctaLabel: String(data.ctaLabel || 'View deal'),
      targetHref: String(data.targetHref || '#pricing'),
    };
  } catch {
    return null;
  }
}

export async function savePromoBannerSetting(setting: PromoBannerSetting): Promise<void> {
  const path = 'studioSettings/promoBanner';
  const cleanHref =
    setting.targetHref.trim().startsWith('#') || setting.targetHref.trim().startsWith('/')
      ? setting.targetHref.trim().slice(0, 80)
      : '#pricing';
  try {
    await setDoc(doc(db, 'studioSettings', 'promoBanner'), {
      enabled: Boolean(setting.enabled),
      headline: (setting.headline.trim() || 'Special graphic design bundles available this week').slice(0, 160),
      ctaLabel: (setting.ctaLabel.trim() || 'Claim offer').slice(0, 40),
      targetHref: cleanHref,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchAvailabilitySetting(): Promise<StudioAvailabilitySetting | null> {
  try {
    const snap = await getDoc(doc(db, 'studioSettings', 'availability'));
    if (!snap.exists()) return null;
    const data = snap.data();
    const rawMode = String(data.mode || 'open_rush') as AvailabilityMode;
    const mode: AvailabilityMode =
      rawMode in AVAILABILITY_PRESETS ? rawMode : 'open_rush';
    return {
      mode,
      message: String(data.message || AVAILABILITY_PRESETS[mode].defaultMessage),
    };
  } catch {
    return null;
  }
}

export async function saveAvailabilitySetting(setting: StudioAvailabilitySetting): Promise<void> {
  const path = 'studioSettings/availability';
  const preset = AVAILABILITY_PRESETS[setting.mode] ?? AVAILABILITY_PRESETS.open_rush;
  try {
    await setDoc(doc(db, 'studioSettings', 'availability'), {
      mode: setting.mode,
      message: (setting.message.trim() || preset.defaultMessage).slice(0, 140),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function sanitizePaystackUrl(raw?: string | null): string {
  const trimmed = (raw || '').trim().slice(0, 240);
  if (!trimmed) return '';
  if (/^https:\/\/(www\.)?(paystack\.com|paystack\.shop)\/[a-zA-Z0-9_./?=&-]+$/.test(trimmed)) {
    return trimmed;
  }
  return '';
}

export async function fetchPaystackSetting(): Promise<PaystackSetting | null> {
  try {
    const snap = await getDoc(doc(db, 'studioSettings', 'paystack'));
    if (!snap.exists()) return null;
    const data = snap.data();
    const rawFeeVal =
      typeof data.feeValue === 'number' && Number.isFinite(data.feeValue)
        ? Math.max(0, Math.min(50, Number(data.feeValue)))
        : 2.5;
    return {
      enabled: Boolean(data.enabled),
      checkoutUrl: sanitizePaystackUrl(typeof data.checkoutUrl === 'string' ? data.checkoutUrl : ''),
      label: String(data.label || 'Pay with Paystack (Card / MoMo / Bank)'),
      feeEnabled: typeof data.feeEnabled === 'boolean' ? data.feeEnabled : true,
      feeType: data.feeType === 'flat' ? 'flat' : 'percent',
      feeValue: rawFeeVal,
    };
  } catch {
    return null;
  }
}

export async function savePaystackSetting(setting: PaystackSetting): Promise<void> {
  const path = 'studioSettings/paystack';
  const rawUrl = setting.checkoutUrl.trim();
  const cleanUrl = sanitizePaystackUrl(rawUrl);
  if (rawUrl && !cleanUrl) {
    throw new Error('Please enter a valid Paystack link starting with https://paystack.com/ or https://paystack.shop/');
  }
  const cleanFeeType = setting.feeType === 'flat' ? 'flat' : 'percent';
  const rawFeeVal =
    typeof setting.feeValue === 'number' && Number.isFinite(setting.feeValue)
      ? setting.feeValue
      : 2.5;
  const cleanFeeVal = Math.max(0, Math.min(50, Number(rawFeeVal.toFixed(2))));

  try {
    await setDoc(doc(db, 'studioSettings', 'paystack'), {
      enabled: Boolean(setting.enabled && cleanUrl),
      checkoutUrl: cleanUrl,
      label: (setting.label.trim() || 'Pay with Paystack (Card / MoMo / Bank)').slice(0, 80),
      feeEnabled: setting.feeEnabled !== false && cleanFeeVal > 0,
      feeType: cleanFeeType,
      feeValue: cleanFeeVal,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface StudioProfileSetting {
  photoUrl: string;
  headline?: string;
  bio?: string;
  updatedAt?: any;
}

export async function fetchStudioProfileSetting(): Promise<StudioProfileSetting | null> {
  try {
    const snap = await getDoc(doc(db, 'studioSettings', 'profile'));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
      headline: typeof data.headline === 'string' ? data.headline : '',
      bio: typeof data.bio === 'string' ? data.bio : '',
    };
  } catch {
    return null;
  }
}

export async function saveStudioProfileSetting(setting: {
  photoUrl: string;
  headline?: string;
  bio?: string;
}): Promise<void> {
  const path = 'studioSettings/profile';
  try {
    await setDoc(doc(db, 'studioSettings', 'profile'), {
      photoUrl: setting.photoUrl.trim() || '/assets/smartdon/portrait.jpg',
      headline: (setting.headline || '').trim().slice(0, 120),
      bio: (setting.bio || '').trim().slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface StudioInternationalSetting {
  usdPerGhs: number;
  eurPerGhs: number;
  gbpPerGhs: number;
  autoDetectCurrency: boolean;
  backupMethodsTitle: string;
  backupMethodsNote: string;
  wiseEmail: string;
  remitlyName: string;
  bankDetails: string;
}

export const DEFAULT_INTERNATIONAL_SETTING: StudioInternationalSetting = {
  usdPerGhs: 11.93,
  eurPerGhs: 12.74,
  gbpPerGhs: 15.24,
  autoDetectCurrency: true,
  backupMethodsTitle: 'Global Transfers & Remittances',
  backupMethodsNote:
    'Card declined internationally? We also accept Wise, WorldRemit, Remitly, and Western Union. Send a screenshot of your transfer on WhatsApp to confirm and start right away.',
  wiseEmail: '',
  remitlyName: '',
  bankDetails: '',
};

function sanitizePositiveRate(raw: unknown, fallback: number): number {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || num <= 0 || num > 1000) return fallback;
  return Number(num.toFixed(4));
}

export async function fetchStudioInternationalSetting(): Promise<StudioInternationalSetting> {
  try {
    const snap = await getDoc(doc(db, 'studioSettings', 'international'));
    if (!snap.exists()) return { ...DEFAULT_INTERNATIONAL_SETTING };
    const d = snap.data();
    return {
      usdPerGhs: sanitizePositiveRate(d.usdPerGhs, DEFAULT_INTERNATIONAL_SETTING.usdPerGhs),
      eurPerGhs: sanitizePositiveRate(d.eurPerGhs, DEFAULT_INTERNATIONAL_SETTING.eurPerGhs),
      gbpPerGhs: sanitizePositiveRate(d.gbpPerGhs, DEFAULT_INTERNATIONAL_SETTING.gbpPerGhs),
      autoDetectCurrency:
        typeof d.autoDetectCurrency === 'boolean'
          ? d.autoDetectCurrency
          : DEFAULT_INTERNATIONAL_SETTING.autoDetectCurrency,
      backupMethodsTitle:
        typeof d.backupMethodsTitle === 'string' && d.backupMethodsTitle.trim()
          ? d.backupMethodsTitle.trim()
          : DEFAULT_INTERNATIONAL_SETTING.backupMethodsTitle,
      backupMethodsNote:
        typeof d.backupMethodsNote === 'string' && d.backupMethodsNote.trim()
          ? d.backupMethodsNote.trim()
          : DEFAULT_INTERNATIONAL_SETTING.backupMethodsNote,
      wiseEmail: typeof d.wiseEmail === 'string' ? d.wiseEmail.trim() : '',
      remitlyName: typeof d.remitlyName === 'string' ? d.remitlyName.trim() : '',
      bankDetails: typeof d.bankDetails === 'string' ? d.bankDetails.trim() : '',
    };
  } catch {
    return { ...DEFAULT_INTERNATIONAL_SETTING };
  }
}

export async function saveStudioInternationalSetting(
  setting: StudioInternationalSetting,
): Promise<void> {
  const path = 'studioSettings/international';
  try {
    await setDoc(doc(db, 'studioSettings', 'international'), {
      usdPerGhs: sanitizePositiveRate(setting.usdPerGhs, DEFAULT_INTERNATIONAL_SETTING.usdPerGhs),
      eurPerGhs: sanitizePositiveRate(setting.eurPerGhs, DEFAULT_INTERNATIONAL_SETTING.eurPerGhs),
      gbpPerGhs: sanitizePositiveRate(setting.gbpPerGhs, DEFAULT_INTERNATIONAL_SETTING.gbpPerGhs),
      autoDetectCurrency: Boolean(setting.autoDetectCurrency),
      backupMethodsTitle: (setting.backupMethodsTitle || '').trim().slice(0, 80),
      backupMethodsNote: (setting.backupMethodsNote || '').trim().slice(0, 600),
      wiseEmail: (setting.wiseEmail || '').trim().slice(0, 120),
      remitlyName: (setting.remitlyName || '').trim().slice(0, 120),
      bankDetails: (setting.bankDetails || '').trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface ClientProfileDoc {
  uid: string;
  displayName: string;
  email: string;
  photoUrl: string;
  vipCode: string;
  brandDna: string;
  savedStyleIds: number[];
  trackingCodes: string[];
  updatedAtMs: number;
}

export function generateVipCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `SDG-VIP-${suffix}`;
}

function sanitizeVipCode(raw: string | undefined): string {
  const cleaned = (raw || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (/^SDG-VIP-[A-Z0-9]{4,16}$/.test(cleaned)) {
    return cleaned.slice(0, 24);
  }
  return generateVipCode();
}

function sanitizeStyleIds(ids: unknown): number[] {
  if (!Array.isArray(ids)) return [];
  const unique = new Set<number>();
  for (const val of ids) {
    if (typeof val === 'number' && Number.isInteger(val) && val >= 0) {
      unique.add(val);
      if (unique.size >= 40) break;
    }
  }
  return Array.from(unique);
}

function sanitizeTrackingCodeList(codes: unknown): string[] {
  if (!Array.isArray(codes)) return [];
  const unique = new Set<string>();
  for (const val of codes) {
    if (typeof val === 'string') {
      const clean = sanitizeTrackingCode(val);
      if (clean.length >= 4) {
        unique.add(clean);
        if (unique.size >= 20) break;
      }
    }
  }
  return Array.from(unique);
}

function sanitizeProfilePhoto(raw: string | undefined): string {
  const val = (raw || '').trim();
  if (!val) return '';
  if (val.length > 250_000) return '';
  if (
    val.startsWith('https://') ||
    val.startsWith('/assets/') ||
    /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(val)
  ) {
    return val;
  }
  return '';
}

export async function fetchOrCreateClientProfile(params: {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  localSavedIds: number[];
  localTrackingCodes: string[];
  localVipCode: string;
  localBrandDna: string;
}): Promise<ClientProfileDoc> {
  const path = `clientProfiles/${params.uid}`;
  const ref = doc(db, 'clientProfiles', params.uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const cleanName = (params.displayName || 'Smart Don Client').trim().slice(0, 80) || 'Smart Don Client';
  const cleanEmail = params.email.trim().slice(0, 160);
  const fallbackPhoto = sanitizeProfilePhoto(params.photoUrl);

  if (!snap.exists()) {
    const initialSaved = sanitizeStyleIds(params.localSavedIds);
    const initialCodes = sanitizeTrackingCodeList(params.localTrackingCodes);
    const initialVip = sanitizeVipCode(params.localVipCode);
    const initialDna = params.localBrandDna.trim().slice(0, 300);

    try {
      await setDoc(ref, {
        uid: params.uid,
        displayName: cleanName,
        email: cleanEmail,
        photoUrl: fallbackPhoto,
        vipCode: initialVip,
        brandDna: initialDna,
        savedStyleIds: initialSaved,
        trackingCodes: initialCodes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }

    return {
      uid: params.uid,
      displayName: cleanName,
      email: cleanEmail,
      photoUrl: fallbackPhoto,
      vipCode: initialVip,
      brandDna: initialDna,
      savedStyleIds: initialSaved,
      trackingCodes: initialCodes,
      updatedAtMs: Date.now(),
    };
  }

  const data = snap.data();
  const cloudSaved = sanitizeStyleIds(data.savedStyleIds);
  const cloudCodes = sanitizeTrackingCodeList(data.trackingCodes);
  const mergedSaved = sanitizeStyleIds([...cloudSaved, ...params.localSavedIds]);
  const mergedCodes = sanitizeTrackingCodeList([...params.localTrackingCodes, ...cloudCodes]);
  const cloudVip = sanitizeVipCode(typeof data.vipCode === 'string' ? data.vipCode : params.localVipCode);
  const cloudDna = (typeof data.brandDna === 'string' && data.brandDna.trim())
    ? data.brandDna.trim().slice(0, 300)
    : params.localBrandDna.trim().slice(0, 300);
  const cloudName = (typeof data.displayName === 'string' && data.displayName.trim())
    ? data.displayName.trim().slice(0, 80)
    : cleanName;
  const cloudPhoto = typeof data.photoUrl === 'string'
    ? sanitizeProfilePhoto(data.photoUrl)
    : fallbackPhoto;

  const needsSync =
    mergedSaved.length !== cloudSaved.length ||
    mergedCodes.length !== cloudCodes.length ||
    (!data.brandDna && Boolean(cloudDna)) ||
    (!('photoUrl' in data) && Boolean(fallbackPhoto));

  if (needsSync) {
    try {
      await updateDoc(ref, {
        displayName: cloudName,
        photoUrl: cloudPhoto,
        vipCode: cloudVip,
        brandDna: cloudDna,
        savedStyleIds: mergedSaved,
        trackingCodes: mergedCodes,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  return {
    uid: params.uid,
    displayName: cloudName,
    email: String(data.email || cleanEmail),
    photoUrl: cloudPhoto,
    vipCode: cloudVip,
    brandDna: cloudDna,
    savedStyleIds: mergedSaved,
    trackingCodes: mergedCodes,
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

export async function syncClientProfileToCloud(
  uid: string,
  patch: Partial<{
    displayName: string;
    photoUrl: string;
    vipCode: string;
    brandDna: string;
    savedStyleIds: number[];
    trackingCodes: string[];
  }>,
): Promise<void> {
  const path = `clientProfiles/${uid}`;
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (patch.displayName !== undefined) {
    payload.displayName = (patch.displayName.trim() || 'Smart Don Client').slice(0, 80);
  }
  if (patch.photoUrl !== undefined) {
    payload.photoUrl = sanitizeProfilePhoto(patch.photoUrl);
  }
  if (patch.vipCode !== undefined) {
    payload.vipCode = sanitizeVipCode(patch.vipCode);
  }
  if (patch.brandDna !== undefined) {
    payload.brandDna = patch.brandDna.trim().slice(0, 300);
  }
  if (patch.savedStyleIds !== undefined) {
    payload.savedStyleIds = sanitizeStyleIds(patch.savedStyleIds);
  }
  if (patch.trackingCodes !== undefined) {
    payload.trackingCodes = sanitizeTrackingCodeList(patch.trackingCodes);
  }

  try {
    await updateDoc(doc(db, 'clientProfiles', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchOrderTracksByCodes(codes: string[]): Promise<OrderTrackDoc[]> {
  const cleanCodes = sanitizeTrackingCodeList(codes).slice(0, 10);
  if (cleanCodes.length === 0) return [];
  const results = await Promise.all(
    cleanCodes.map(async (code) => {
      try {
        return await lookupOrderTrack(code);
      } catch {
        return null;
      }
    }),
  );
  return results.filter((docItem): docItem is OrderTrackDoc => Boolean(docItem));
}

export interface ClientReviewDoc {
  id: string;
  trackingCode: string;
  clientName: string;
  designType: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAtMs: number;
}

export async function submitClientReview(input: {
  trackingCode: string;
  clientName: string;
  designType: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const code = sanitizeTrackingCode(input.trackingCode);
  const path = `reviews/${code}`;
  const cleanName = (input.clientName.trim() || 'Smart Don Client').slice(0, 60);
  const cleanType = (input.designType.trim() || 'Graphic Design').slice(0, 120);
  const cleanRating = Math.max(1, Math.min(5, Math.round(input.rating)));
  const cleanComment = input.comment.trim().slice(0, 300);

  if (cleanComment.length < 5) {
    throw new Error('Please write at least 5 characters for your review.');
  }

  try {
    await setDoc(doc(db, 'reviews', code), {
      trackingCode: code,
      clientName: cleanName,
      designType: cleanType,
      rating: cleanRating,
      comment: cleanComment,
      approved: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchApprovedReviews(): Promise<ClientReviewDoc[]> {
  try {
    const q = query(
      collection(db, 'reviews'),
      where('approved', '==', true),
      limit(18),
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          trackingCode: String(data.trackingCode || d.id),
          clientName: String(data.clientName || 'Client'),
          designType: String(data.designType || 'Graphic Design'),
          rating: typeof data.rating === 'number' ? data.rating : 5,
          comment: String(data.comment || ''),
          approved: Boolean(data.approved),
          createdAtMs: tsToMs(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    return [];
  }
}

export async function fetchAllReviewsForAdmin(): Promise<ClientReviewDoc[]> {
  const path = 'reviews';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        trackingCode: String(data.trackingCode || d.id),
        clientName: String(data.clientName || 'Client'),
        designType: String(data.designType || 'Graphic Design'),
        rating: typeof data.rating === 'number' ? data.rating : 5,
        comment: String(data.comment || ''),
        approved: Boolean(data.approved),
        createdAtMs: tsToMs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function setReviewApproval(reviewId: string, approved: boolean): Promise<void> {
  const docId = reviewId.trim();
  const path = `reviews/${docId}`;
  const ref = doc(db, 'reviews', docId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('This review no longer exists.');
    }
    const existing = snap.data();
    const expectedKeys = [
      'trackingCode',
      'clientName',
      'designType',
      'rating',
      'comment',
      'approved',
      'createdAt',
      'updatedAt',
    ];
    const keys = Object.keys(existing);
    const hasExactKeys =
      keys.length === expectedKeys.length &&
      expectedKeys.every((k) => Object.prototype.hasOwnProperty.call(existing, k));

    const existingRating = existing.rating;
    const isAlreadyCompliant =
      hasExactKeys &&
      existing.trackingCode === docId &&
      typeof existing.clientName === 'string' &&
      existing.clientName.length >= 1 &&
      existing.clientName.length <= 60 &&
      typeof existing.designType === 'string' &&
      existing.designType.length >= 1 &&
      existing.designType.length <= 120 &&
      typeof existingRating === 'number' &&
      Number.isInteger(existingRating) &&
      existingRating >= 1 &&
      existingRating <= 5 &&
      typeof existing.comment === 'string' &&
      existing.comment.length >= 5 &&
      existing.comment.length <= 300 &&
      typeof existing.approved === 'boolean' &&
      existing.createdAt instanceof Timestamp &&
      existing.updatedAt instanceof Timestamp;

    if (isAlreadyCompliant) {
      await updateDoc(ref, {
        approved,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const cleanCode = sanitizeTrackingCode(
      typeof existing.trackingCode === 'string' && existing.trackingCode.trim()
        ? existing.trackingCode
        : docId,
    );
    const cleanName =
      (typeof existing.clientName === 'string' ? existing.clientName.trim() : '') ||
      'Smart Don Client';
    const cleanType =
      (typeof existing.designType === 'string' ? existing.designType.trim() : '') ||
      'Graphic Design';
    const rawRating = Number(existing.rating);
    const cleanRating = Number.isFinite(rawRating)
      ? Math.max(1, Math.min(5, Math.round(rawRating)))
      : 5;
    const rawComment =
      (typeof existing.comment === 'string' ? existing.comment.trim() : '') || 'Great design service!';
    const cleanComment =
      rawComment.length >= 5 ? rawComment.slice(0, 300) : `${rawComment} — verified`.slice(0, 300);

    await setDoc(ref, {
      trackingCode: cleanCode || docId,
      clientName: cleanName.slice(0, 60),
      designType: cleanType.slice(0, 120),
      rating: cleanRating,
      comment: cleanComment,
      approved: Boolean(approved),
      createdAt: existing.createdAt instanceof Timestamp ? existing.createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteClientReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface SiteVisitDoc {
  id: string;
  dateKey: string;
  visitorKey: string;
  device: 'mobile' | 'tablet' | 'desktop';
  source: string;
  entryPath: string;
  isPwa: boolean;
  createdAtMs: number;
}

export interface SiteVisitStats {
  totalVisits: number;
  todayVisits: number;
  last7DaysVisits: number;
  uniqueVisitors: number;
  pwaOpens: number;
  deviceCounts: {
    mobile: number;
    tablet: number;
    desktop: number;
  };
  topSources: Array<{ name: string; count: number }>;
  dailyTrend: Array<{ dateKey: string; label: string; count: number }>;
  recentVisits: SiteVisitDoc[];
}

const VISIT_SESSION_KEY = 'smartdon_visit_recorded_v1';
const VISITOR_DEVICE_KEY = 'smartdon_visitor_key_v1';
let visitRecordedInMemory = false;

function formatLocalDateKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getOrCreateVisitorKey(): string {
  try {
    const existing = localStorage.getItem(VISITOR_DEVICE_KEY) || '';
    if (/^[a-zA-Z0-9_-]{4,40}$/.test(existing)) {
      return existing;
    }
    const created = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`.slice(0, 40);
    localStorage.setItem(VISITOR_DEVICE_KEY, created);
    return created;
  } catch {
    return `v_${Date.now().toString(36)}`.slice(0, 40);
  }
}

export async function recordSiteVisit(): Promise<void> {
  if (visitRecordedInMemory || typeof window === 'undefined') return;
  try {
    if (sessionStorage.getItem(VISIT_SESSION_KEY) === '1') {
      visitRecordedInMemory = true;
      return;
    }
  } catch {
    // Ignore storage access errors
  }

  visitRecordedInMemory = true;
  try {
    sessionStorage.setItem(VISIT_SESSION_KEY, '1');
  } catch {
    // Ignore
  }

  const ua = navigator.userAgent || '';
  const isPwa =
    Boolean(window.matchMedia?.('(display-mode: standalone)').matches) ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

  let device: 'mobile' | 'tablet' | 'desktop' = 'desktop';
  if (/iPad|Tablet/i.test(ua) || (window.innerWidth >= 640 && window.innerWidth < 1024)) {
    device = 'tablet';
  } else if (/Mobi|Android|iPhone|iPod/i.test(ua) || window.innerWidth < 640) {
    device = 'mobile';
  }

  const params = new URLSearchParams(window.location.search);
  let source = 'Direct / WhatsApp';
  const utm = (params.get('utm_source') || params.get('ref') || '').trim();
  if (isPwa) {
    source = 'Installed App (PWA)';
  } else if (utm) {
    source = utm.replace(/[\r\n<>]/g, ' ').slice(0, 80);
  } else if (params.get('track')) {
    source = 'Order Tracker Link';
  } else if (params.get('design')) {
    source = 'Shared Design Link';
  } else if (params.get('cat')) {
    source = 'Shared Category Link';
  } else if (document.referrer) {
    try {
      const refHost = new URL(document.referrer).hostname.replace(/^www\./, '');
      if (refHost && refHost !== window.location.hostname) {
        source = refHost.slice(0, 80);
      }
    } catch {
      // Keep default source
    }
  }

  const rawEntry = window.location.hash
    ? `/${window.location.hash}`
    : params.get('track')
      ? '/?track'
      : params.get('design')
        ? '/?design'
        : window.location.pathname || '/';
  const entryPath = (rawEntry.trim() || '/').slice(0, 80);

  const visitId = makeDocId('visit');
  const payload = {
    dateKey: formatLocalDateKey(),
    visitorKey: getOrCreateVisitorKey(),
    device,
    source: source || 'Direct / WhatsApp',
    entryPath,
    isPwa,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'siteVisits', visitId), payload);
  } catch {
    // Silent fail for visitors so analytics never interrupt UX
  }
}

export async function fetchSiteVisitStats(): Promise<SiteVisitStats> {
  const path = 'siteVisits';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(250),
    );
    const [countSnap, listSnap] = await Promise.all([
      getCountFromServer(collection(db, path)).catch(() => null),
      getDocs(q),
    ]);

    const recentVisits: SiteVisitDoc[] = listSnap.docs.map((d) => {
      const data = d.data();
      const rawDevice = data.device;
      const device: 'mobile' | 'tablet' | 'desktop' =
        rawDevice === 'mobile' || rawDevice === 'tablet' ? rawDevice : 'desktop';
      return {
        id: d.id,
        dateKey: String(data.dateKey || ''),
        visitorKey: String(data.visitorKey || ''),
        device,
        source: String(data.source || 'Direct / WhatsApp'),
        entryPath: String(data.entryPath || '/'),
        isPwa: Boolean(data.isPwa),
        createdAtMs: tsToMs(data.createdAt),
      };
    });

    const todayKey = formatLocalDateKey();
    const daySlots: Array<{ dateKey: string; label: string; count: number }> = [];
    const dayIndex = new Map<string, number>();

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dk = formatLocalDateKey(d);
      const label = i === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' });
      dayIndex.set(dk, daySlots.length);
      daySlots.push({ dateKey: dk, label, count: 0 });
    }

    const uniqueKeys = new Set<string>();
    const sourceMap = new Map<string, number>();
    const deviceCounts = { mobile: 0, tablet: 0, desktop: 0 };
    let todayVisits = 0;
    let last7DaysVisits = 0;
    let pwaOpens = 0;

    for (const v of recentVisits) {
      if (v.visitorKey) uniqueKeys.add(v.visitorKey);
      if (v.dateKey === todayKey) todayVisits += 1;
      if (v.isPwa) pwaOpens += 1;
      deviceCounts[v.device] += 1;
      sourceMap.set(v.source, (sourceMap.get(v.source) ?? 0) + 1);

      const slotIdx = dayIndex.get(v.dateKey);
      if (slotIdx !== undefined) {
        daySlots[slotIdx].count += 1;
        last7DaysVisits += 1;
      }
    }

    const topSources = Array.from(sourceMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const serverTotal = countSnap ? countSnap.data().count : recentVisits.length;

    return {
      totalVisits: Math.max(serverTotal, recentVisits.length),
      todayVisits,
      last7DaysVisits,
      uniqueVisitors: uniqueKeys.size,
      pwaOpens,
      deviceCounts,
      topSources,
      dailyTrend: daySlots,
      recentVisits: recentVisits.slice(0, 15),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface PromoCodeDoc {
  id: string;
  code: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  label: string;
  expiresAtDate: string;
  active: boolean;
  createdAtMs: number;
}

function sanitizeCouponCodeId(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, '')
    .slice(0, 24);
}

export async function fetchActivePromoCodes(): Promise<PromoCodeDoc[]> {
  try {
    const q = query(
      collection(db, 'promoCodes'),
      where('active', '==', true),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        code: String(data.code || d.id),
        discountType: data.discountType === 'flat' ? 'flat' : 'percent',
        discountValue: typeof data.discountValue === 'number' ? data.discountValue : 10,
        label: String(data.label || 'Studio Discount'),
        expiresAtDate: typeof data.expiresAtDate === 'string' ? data.expiresAtDate : '',
        active: Boolean(data.active),
        createdAtMs: tsToMs(data.createdAt),
      };
    });
  } catch {
    return [];
  }
}

export async function fetchAllPromoCodesForAdmin(): Promise<PromoCodeDoc[]> {
  const path = 'promoCodes';
  try {
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'desc'),
      limit(40),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        code: String(data.code || d.id),
        discountType: data.discountType === 'flat' ? 'flat' : 'percent',
        discountValue: typeof data.discountValue === 'number' ? data.discountValue : 10,
        label: String(data.label || 'Studio Discount'),
        expiresAtDate: typeof data.expiresAtDate === 'string' ? data.expiresAtDate : '',
        active: Boolean(data.active),
        createdAtMs: tsToMs(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertPromoCode(input: {
  code: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  label?: string;
  expiresAtDate?: string;
  active?: boolean;
}): Promise<void> {
  const cleanCode = sanitizeCouponCodeId(input.code);
  if (cleanCode.length < 3 || !/^[A-Z0-9-]+$/.test(cleanCode)) {
    throw new Error('Coupon code must be 3–24 letters, numbers, or dashes (e.g. EASTER15).');
  }
  const discountType: 'percent' | 'flat' = input.discountType === 'flat' ? 'flat' : 'percent';
  const maxAllowed = discountType === 'percent' ? 80 : 500;
  const valNum = Math.max(1, Math.min(maxAllowed, Number(Number(input.discountValue || 0).toFixed(2))));
  const cleanLabel = (
    (input.label || '').trim() ||
    (discountType === 'percent' ? `${valNum}% Studio Discount` : `GH₵${valNum} Off Order`)
  ).slice(0, 80);
  const cleanExpiry =
    typeof input.expiresAtDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.expiresAtDate.trim())
      ? input.expiresAtDate.trim()
      : '';

  const path = `promoCodes/${cleanCode}`;
  const ref = doc(db, 'promoCodes', cleanCode);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        discountType,
        discountValue: valNum,
        label: cleanLabel,
        expiresAtDate: cleanExpiry,
        active: input.active !== false,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        code: cleanCode,
        discountType,
        discountValue: valNum,
        label: cleanLabel,
        expiresAtDate: cleanExpiry,
        active: input.active !== false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePromoCode(codeId: string): Promise<void> {
  const cleanCode = sanitizeCouponCodeId(codeId);
  const path = `promoCodes/${cleanCode}`;
  try {
    await deleteDoc(doc(db, 'promoCodes', cleanCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface StudioSmsSetting {
  enabled: boolean;
  ownerPhone: string;
  customTemplate: string;
}

export async function fetchStudioSmsSetting(): Promise<StudioSmsSetting> {
  try {
    const snap = await getDoc(doc(db, 'studioSettings', 'sms'));
    if (!snap.exists()) {
      return {
        enabled: true,
        ownerPhone: '+233537714873',
        customTemplate: 'New order {code} from {name} ({type})! Check your Smart Don Studio Inbox.',
      };
    }
    const data = snap.data();
    return {
      enabled: typeof data.enabled === 'boolean' ? data.enabled : true,
      ownerPhone: typeof data.ownerPhone === 'string' && data.ownerPhone.trim() ? data.ownerPhone.trim() : '+233537714873',
      customTemplate: typeof data.customTemplate === 'string' && data.customTemplate.trim()
        ? data.customTemplate.trim()
        : 'New order {code} from {name} ({type})! Check your Smart Don Studio Inbox.',
    };
  } catch {
    return {
      enabled: true,
      ownerPhone: '+233537714873',
      customTemplate: 'New order {code} from {name} ({type})! Check your Smart Don Studio Inbox.',
    };
  }
}

export async function saveStudioSmsSetting(setting: StudioSmsSetting): Promise<void> {
  const path = 'studioSettings/sms';
  try {
    await setDoc(doc(db, 'studioSettings', 'sms'), {
      enabled: Boolean(setting.enabled),
      ownerPhone: (setting.ownerPhone.trim() || '+233537714873').slice(0, 40),
      customTemplate: (setting.customTemplate.trim() || 'New order {code} from {name} ({type})! Check your Smart Don Studio Inbox.').slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function sendOwnerSmsAlert(payload: {
  orderCode: string;
  clientName: string;
  designType: string;
  phone: string;
}): Promise<void> {
  try {
    const settings = await fetchStudioSmsSetting();
    if (!settings.enabled) return;

    const msg = settings.customTemplate
      .replace(/\{code\}/g, payload.orderCode)
      .replace(/\{name\}/g, payload.clientName)
      .replace(/\{type\}/g, payload.designType)
      .replace(/\{phone\}/g, payload.phone);

    await fetch('/api/studio/send-sms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        phone: settings.ownerPhone,
        message: msg,
        orderCode: payload.orderCode,
        clientName: payload.clientName,
      }),
    });
  } catch {
    // Silent fail for background notification
  }
}




