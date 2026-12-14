import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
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

export interface OrderTrackDoc {
  trackingCode: string;
  firstName: string;
  designType: string;
  stage: OrderStage;
  statusNote: string;
  eta: string;
  proofImageUrl: string;
  proofStatus: ProofStatus;
  clientFeedback: string;
  revisionsUsed: number;
  receiptAmount: string;
  paymentStatus: PaymentStatus;
  paymentMethod: string;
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

  const trackPayload = {
    trackingCode,
    firstName,
    designType: cleanType,
    stage: 'received' as OrderStage,
    statusNote: 'Brief received. Smart Don will confirm details on WhatsApp.',
    eta: brief.deadline?.trim().slice(0, 80) || 'Within 24 hours',
    proofImageUrl: '',
    proofStatus: 'none' as ProofStatus,
    clientFeedback: '',
    revisionsUsed: 0,
    receiptAmount: '',
    paymentStatus: 'unpaid' as PaymentStatus,
    paymentMethod: 'MTN MoMo',
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'inquiries', id), inquiryPayload);
    batch.set(doc(db, 'orderTracks', trackingCode), trackPayload);
    await batch.commit();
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
      proofStatus: (data.proofStatus as ProofStatus) || 'none',
      clientFeedback: typeof data.clientFeedback === 'string' ? data.clientFeedback : '',
      revisionsUsed: typeof data.revisionsUsed === 'number' ? data.revisionsUsed : 0,
      receiptAmount: typeof data.receiptAmount === 'string' ? data.receiptAmount : '',
      paymentStatus: (data.paymentStatus as PaymentStatus) || 'unpaid',
      paymentMethod: typeof data.paymentMethod === 'string' ? data.paymentMethod : 'MTN MoMo',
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
  proofStatus?: ProofStatus;
  revisionsUsed?: number;
  receiptAmount?: string;
  paymentStatus?: PaymentStatus;
  paymentMethod?: string;
  inquiryId?: string;
}): Promise<string> {
  const code = sanitizeTrackingCode(input.trackingCode) || generateTrackingCode();
  const trackPath = `orderTracks/${code}`;

  const cleanProofUrl = (input.proofImageUrl ?? '').trim().slice(0, 250000);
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
    proofStatus: resolvedProofStatus,
    clientFeedback: '',
    revisionsUsed: Math.max(0, Math.min(2, Math.round(input.revisionsUsed ?? 0))),
    receiptAmount: (input.receiptAmount ?? '').trim().slice(0, 40),
    paymentStatus: input.paymentStatus ?? 'unpaid',
    paymentMethod: (input.paymentMethod ?? 'MTN MoMo').trim().slice(0, 60),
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
      await updateDoc(doc(db, 'orderTracks', code), {
        firstName: payload.firstName,
        designType: payload.designType,
        stage: payload.stage,
        statusNote: payload.statusNote,
        eta: payload.eta,
        proofImageUrl: payload.proofImageUrl,
        proofStatus: payload.proofStatus,
        clientFeedback: preserveFeedback.slice(0, 400),
        revisionsUsed:
          typeof input.revisionsUsed === 'number'
            ? payload.revisionsUsed
            : typeof existingData.revisionsUsed === 'number'
              ? existingData.revisionsUsed
              : 0,
        receiptAmount: payload.receiptAmount,
        paymentStatus: payload.paymentStatus,
        paymentMethod: payload.paymentMethod,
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
      const cleanFeedback = (input.feedback ?? '').trim().slice(0, 400);
      if (cleanFeedback.length < 3) {
        throw new Error('Please describe the edit you want (at least 3 characters).');
      }
      await updateDoc(doc(db, 'orderTracks', code), {
        proofStatus: 'revision_requested',
        stage: 'revisions',
        revisionsUsed: nextRev,
        clientFeedback: cleanFeedback,
        updatedAt: serverTimestamp(),
      });
    }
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
        proofStatus: (data.proofStatus as ProofStatus) || 'none',
        clientFeedback: typeof data.clientFeedback === 'string' ? data.clientFeedback : '',
        revisionsUsed: typeof data.revisionsUsed === 'number' ? data.revisionsUsed : 0,
        receiptAmount: typeof data.receiptAmount === 'string' ? data.receiptAmount : '',
        paymentStatus: (data.paymentStatus as PaymentStatus) || 'unpaid',
        paymentMethod: typeof data.paymentMethod === 'string' ? data.paymentMethod : 'MTN MoMo',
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
      limit(50),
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
      limit(20),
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

