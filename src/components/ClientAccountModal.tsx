import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  Award,
  Bookmark,
  Camera,
  Check,
  Copy,
  FileText,
  LogIn,
  LogOut,
  PackageCheck,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Share2,
  Trash2,
  UserCircle2,
  X,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import { buildWhatsAppUrl } from '../data/siteData';
import { optimizeAvatarImage } from '../utils/imageOptimizer';
import {
  ClientProfileDoc,
  OrderTrackDoc,
  fetchOrderTracksByCodes,
  sanitizeTrackingCode,
  syncClientProfileToCloud,
} from '../services/studioStore';
import { AppLang } from '../utils/i18n';

interface ClientAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  clientProfile: ClientProfileDoc | null;
  profileLoading: boolean;
  savedCount: number;
  lang?: AppLang;
  onRefreshProfile: () => Promise<void>;
  onSelectTrackingCode: (code: string) => void;
  onOpenSavedStyles: () => void;
  onStartBriefWithBrandDna: (dna: string) => void;
  onReorderDesign?: (designType: string, trackingCode: string) => void;
}

const STAGE_LABELS: Record<OrderTrackDoc['stage'], string> = {
  received: 'Brief received',
  drafting: 'Designing',
  review: 'First draft ready',
  revisions: 'Final touches',
  ready: 'Delivered',
};

const STAGE_LABELS_FR: Record<OrderTrackDoc['stage'], string> = {
  received: 'Brief reçu',
  drafting: 'En création',
  review: 'Premier aperçu prêt',
  revisions: 'Retouches finales',
  ready: 'Livré',
};

export function ClientAccountModal({
  isOpen,
  onClose,
  user,
  authReady,
  clientProfile,
  profileLoading,
  savedCount,
  lang = 'en',
  onRefreshProfile,
  onSelectTrackingCode,
  onOpenSavedStyles,
  onStartBriefWithBrandDna,
  onReorderDesign,
}: ClientAccountModalProps) {
  const isFr = lang === 'fr';
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);

  const [codeInput, setCodeInput] = useState('');
  const [linkingCode, setLinkingCode] = useState(false);
  const [vipCopied, setVipCopied] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const [orders, setOrders] = useState<OrderTrackDoc[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [clientProfile?.photoUrl, user?.photoURL]);

  useEffect(() => {
    if (clientProfile) {
      setNameInput(clientProfile.displayName);
    }
  }, [clientProfile]);

  useEffect(() => {
    if (!isOpen || !clientProfile) return;
    let cancelled = false;
    setOrdersLoading(true);
    void fetchOrderTracksByCodes(clientProfile.trackingCodes)
      .then((loaded) => {
        if (!cancelled) setOrders(loaded);
      })
      .finally(() => {
        if (!cancelled) setOrdersLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, clientProfile]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google sign-in was cancelled or blocked.',
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    setAuthError(null);
    try {
      await signOut(auth);
      setOrders([]);
    } catch {
      // Ignore sign-out errors
    }
  };

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !nameInput.trim()) return;
    setSavingName(true);
    setAuthError(null);
    try {
      await syncClientProfileToCloud(user.uid, { displayName: nameInput.trim() });
      await onRefreshProfile();
      setNameSaved(true);
      setTimeout(() => setNameSaved(false), 2000);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not update your name.');
    } finally {
      setSavingName(false);
    }
  };

  const handleLinkTrackingCode = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !clientProfile) return;
    const clean = sanitizeTrackingCode(codeInput);
    if (clean.length < 4) {
      setAuthError('Enter a valid tracking code (e.g. SD-7K4M2).');
      return;
    }
    setLinkingCode(true);
    setAuthError(null);
    try {
      const nextCodes = Array.from(
        new Set([clean, ...clientProfile.trackingCodes]),
      ).slice(0, 20);
      await syncClientProfileToCloud(user.uid, { trackingCodes: nextCodes });
      setCodeInput('');
      await onRefreshProfile();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not link that order code.');
    } finally {
      setLinkingCode(false);
    }
  };

  const handleCopyVip = async () => {
    if (!clientProfile) return;
    try {
      await navigator.clipboard.writeText(clientProfile.vipCode);
      setVipCopied(true);
      setTimeout(() => setVipCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleAvatarSelected = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;
    setUploadingPhoto(true);
    setAuthError(null);
    try {
      const optimized = await optimizeAvatarImage(file);
      await syncClientProfileToCloud(user.uid, { photoUrl: optimized.dataUrl });
      await onRefreshProfile();
      setAvatarLoadError(false);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Could not save that profile picture.',
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user) return;
    setUploadingPhoto(true);
    setAuthError(null);
    try {
      await syncClientProfileToCloud(user.uid, { photoUrl: '' });
      await onRefreshProfile();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Could not remove custom profile picture.',
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const activePhotoUrl =
    (clientProfile?.photoUrl && clientProfile.photoUrl.trim()) || '';
  const initials = (
    clientProfile?.displayName ||
    user?.displayName ||
    user?.email ||
    'S'
  )
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Client Account & Saved Orders"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] sm:p-6 overscroll-contain"
    >
      <div className="relative w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#14123a] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-extrabold truncate">
              {isFr ? 'Compte client & portail' : 'Client Account & Cloud Portal'}
            </h3>
            <p className="text-xs text-[#cfcbff] truncate">
              {user
                ? isFr
                  ? `${user.email || 'Connecté'} · Commandes, ADN et pass VIP synchronisés`
                  : `${user.email || 'Signed in'} · Orders, Brand DNA & VIP pass synced`
                : isFr
                  ? 'Connectez-vous avec Google pour sauvegarder vos designs et commandes'
                  : 'Sign in with Google to save your designs and orders across devices'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isFr ? 'Déconnexion' : 'Sign out'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={isFr ? 'Fermer le portail client' : 'Close client portal'}
              className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full hover:bg-white/10 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {!authReady ? (
            <div className="py-12 text-center text-sm text-[#5b5880] dark:text-[#b3afdd]">
              Checking account session...
            </div>
          ) : !user ? (
            <div className="py-6 text-center max-w-md mx-auto space-y-4">
              <UserCircle2 className="w-12 h-12 text-[#ff3d81] mx-auto" aria-hidden="true" />
              <div>
                <h4 className="font-display text-xl font-extrabold text-[#14123a] dark:text-white">
                  {isFr ? 'Créez votre compte client Smart Don' : 'Create your Smart Don client account'}
                </h4>
                <p className="mt-2 text-sm text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
                  {isFr
                    ? 'Une connexion Google crée votre espace personnel : codes de suivi, favoris, ADN de marque et pass VIP synchronisés.'
                    : 'One tap with Google creates your personal client portal—your tracking codes, bookmarked flyer styles, Brand DNA, and Don Club VIP pass stay synced on any phone.'}
                </p>
              </div>

              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-full bg-[#14123a] hover:bg-[#3a36ff] dark:bg-[#ffb400] dark:hover:bg-[#ff3d81] text-white dark:text-[#14123a] dark:hover:text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {signingIn
                    ? isFr
                      ? 'Connexion...'
                      : 'Signing in...'
                    : isFr
                      ? 'Continuer avec Google'
                      : 'Continue with Google'}
                </span>
              </button>

              {authError && (
                <p role="alert" className="text-xs font-semibold text-[#ff3d81]">
                  {authError}
                </p>
              )}
            </div>
          ) : profileLoading && !clientProfile ? (
            <div className="py-12 text-center text-sm text-[#5b5880] dark:text-[#b3afdd]">
              Loading your synced profile...
            </div>
          ) : (
            <>
              {authError && (
                <p role="alert" className="text-xs font-semibold text-[#ff3d81]">
                  {authError}
                </p>
              )}

              {/* Profile Picture Bar */}
              <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-14 h-14 rounded-full overflow-hidden bg-[#14123a] border-2 border-[#ffb400] flex items-center justify-center shrink-0">
                    {activePhotoUrl && !avatarLoadError ? (
                      <img
                        src={activePhotoUrl}
                        alt={clientProfile?.displayName || 'Client profile picture'}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarLoadError(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-display text-xl font-extrabold text-[#ffb400]">
                        {initials}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#14123a] dark:text-white truncate">
                      Profile picture
                    </p>
                    <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
                      Shown in the top-right corner while you’re signed in.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleAvatarSelected(e)}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => photoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {uploadingPhoto
                        ? 'Saving...'
                        : activePhotoUrl
                          ? 'Change photo'
                          : 'Add photo'}
                    </span>
                  </button>

                  {activePhotoUrl && (
                    <button
                      type="button"
                      disabled={uploadingPhoto}
                      onClick={() => void handleRemoveAvatar()}
                      aria-label="Remove profile picture"
                      className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81] hover:text-[#ff3d81] text-[#5b5880] dark:text-[#b3afdd] cursor-pointer disabled:opacity-60"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Profile Name & VIP Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <form
                  onSubmit={handleSaveName}
                  className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 space-y-2.5"
                >
                  <label className="block text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd]">
                    {isFr ? 'Nom affiché' : 'Account display name'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      maxLength={80}
                      placeholder={isFr ? 'Votre nom ou entreprise' : 'Your name or business'}
                      className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                    />
                    <button
                      type="submit"
                      disabled={savingName}
                      className="inline-flex items-center justify-center min-h-[40px] px-3.5 rounded-xl bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {nameSaved
                        ? isFr
                          ? 'Enregistré'
                          : 'Saved'
                        : savingName
                          ? isFr
                            ? 'Enregistrement...'
                            : 'Saving...'
                          : isFr
                            ? 'Enregistrer'
                            : 'Save'}
                    </button>
                  </div>
                </form>

                {clientProfile && (() => {
                  const syncedCount = Math.max(orders.length, clientProfile.trackingCodes?.length || 0);
                  const goal = 5;
                  const progressPct = Math.min(100, Math.round((syncedCount / goal) * 100));
                  const remaining = Math.max(0, goal - syncedCount);
                  const tierLabel =
                    syncedCount >= 5
                      ? isFr
                        ? 'Statut VIP Or'
                        : 'Gold VIP Status'
                      : syncedCount >= 3
                        ? isFr
                          ? 'Statut Prioritaire'
                          : 'Priority Client'
                        : isFr
                          ? 'Membre Studio'
                          : 'Studio Member';
                  return (
                    <div className="rounded-2xl bg-[#14123a] text-white p-4 flex flex-col justify-between gap-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffb400]">
                          <Award className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{isFr ? 'Pass Fidélité & Parrainage VIP' : 'VIP Loyalty & Referral Pass'}</span>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleCopyVip}
                            aria-label={isFr ? 'Copier le code VIP' : 'Copy VIP code'}
                            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 cursor-pointer transition-colors"
                            title={isFr ? 'Copier le code VIP' : 'Copy VIP code'}
                          >
                            {vipCopied ? <Check className="w-3.5 h-3.5 text-[#1faa59]" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                          <a
                            href={buildWhatsAppUrl(
                              `Hello Smart Don! I’m sharing my Smart Don Graphics VIP Referral Pass (${clientProfile.vipCode}) for priority design service and 10% off.`,
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={isFr ? 'Partager sur WhatsApp' : 'Share VIP referral on WhatsApp'}
                            className="p-1.5 rounded-lg bg-[#1faa59] hover:bg-[#17893f] transition-colors"
                            title={isFr ? 'Partager sur WhatsApp' : 'Share on WhatsApp'}
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                      <div>
                        <p className="font-mono text-xl font-extrabold tracking-wider text-[#ffb400] tabular-nums">
                          {clientProfile.vipCode}
                        </p>
                        <p className="text-xs text-[#cfcbff] mt-1">
                          {isFr
                            ? 'Partagez ce code pour offrir −10 % à vos proches et cumuler des avantages studio !'
                            : 'Share with friends to give them 10% off and earn studio loyalty perks!'}
                        </p>
                      </div>
                      {/* Loyalty Milestone Progress */}
                      <div className="pt-2.5 border-t border-white/15 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                          <span className="text-[#ffb400]">{tierLabel}</span>
                          <span className="text-[#e6e3ff] tabular-nums">
                            {syncedCount}/{goal} {isFr ? 'commandes' : 'orders'}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#ff3d81] to-[#ffb400] transition-all"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <p className="text-[11px] text-[#cfcbff]">
                          {remaining === 0
                            ? isFr
                              ? 'Bonus débloqué ! Mentionnez votre code VIP pour un flyer simple offert.'
                              : 'Loyalty bonus unlocked! Mention your VIP code for a complimentary simple flyer perk.'
                            : isFr
                              ? `Encore ${remaining} commande${remaining > 1 ? 's' : ''} pour débloquer votre bonus fidélité.`
                              : `${remaining} more order${remaining === 1 ? '' : 's'} to unlock your free simple flyer loyalty perk.`}
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Saved Brand DNA & Saved Styles Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 flex flex-col justify-between gap-3">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ff3d81]">
                      <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Cloud Saved Styles</span>
                    </p>
                    <p className="mt-1 text-sm font-bold text-[#14123a] dark:text-white tabular-nums">
                      {savedCount} bookmarked portfolio design{savedCount === 1 ? '' : 's'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenSavedStyles();
                    }}
                    className="inline-flex items-center justify-center min-h-[38px] px-4 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] hover:border-[#ff3d81] text-xs font-semibold text-[#14123a] dark:text-white cursor-pointer"
                  >
                    Open moodboard
                  </button>
                </div>

                <div className="rounded-2xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-4 flex flex-col justify-between gap-3">
                  <div>
                    <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400]">
                      <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Saved Brand DNA</span>
                    </p>
                    <p className="mt-1 text-xs text-[#5b5880] dark:text-[#b3afdd] line-clamp-2">
                      {clientProfile?.brandDna
                        ? clientProfile.brandDna
                        : 'Pick your colours in the Brand DNA Studio and it saves here automatically.'}
                    </p>
                  </div>
                  {clientProfile?.brandDna && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onStartBriefWithBrandDna(clientProfile.brandDna);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-4 rounded-full bg-[#3a36ff] hover:bg-[#ff3d81] text-white text-xs font-semibold cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Reuse Brand DNA</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Synced Orders */}
              <div className="space-y-3 pt-2 border-t border-[#d8d3f5] dark:border-[#2d2a6b]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-base font-extrabold text-[#14123a] dark:text-white flex items-center gap-2">
                    <PackageCheck className="w-4 h-4 text-[#1faa59]" aria-hidden="true" />
                    <span>{isFr ? 'Vos commandes synchronisées' : 'Your synced orders'}</span>
                  </h4>

                  <button
                    type="button"
                    onClick={() => void onRefreshProfile()}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400] hover:underline cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isFr ? 'Actualiser' : 'Refresh'}</span>
                  </button>
                </div>

                <form onSubmit={handleLinkTrackingCode} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    maxLength={32}
                    placeholder={isFr ? 'Lier un code existant (ex. SD-7K4M2)' : 'Link an existing tracking code (e.g. SD-7K4M2)'}
                    aria-label={isFr ? 'Lier un code de suivi' : 'Link tracking code to account'}
                    className="flex-1 min-h-[40px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                  <button
                    type="submit"
                    disabled={linkingCode}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{linkingCode ? (isFr ? 'Ajout...' : 'Adding...') : isFr ? 'Lier le code' : 'Link code'}</span>
                  </button>
                </form>

                {ordersLoading ? (
                  <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] py-4 text-center">
                    {isFr ? 'Chargement des commandes...' : 'Loading live order milestones...'}
                  </p>
                ) : orders.length === 0 ? (
                  <p className="text-xs sm:text-sm text-[#5b5880] dark:text-[#b3afdd] py-4 text-center rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28]">
                    {isFr ? (
                      <>Aucune commande liée. Envoyez un brief ou liez un code <span className="font-mono">SD-...</span> ci-dessus.</>
                    ) : (
                      <>No orders linked yet. Submit a brief or link an <span className="font-mono">SD-...</span> code above to track it across devices.</>
                    )}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {orders.map((order) => (
                      <div
                        key={order.trackingCode}
                        className="rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-xs text-[#5b5880] dark:text-[#b3afdd]">
                            <span className="font-mono font-bold text-[#14123a] dark:text-[#ffb400] tabular-nums">
                              {order.trackingCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{isFr ? STAGE_LABELS_FR[order.stage] : STAGE_LABELS[order.stage]}</span>
                          </div>
                          <p className="text-sm font-bold text-[#14123a] dark:text-white truncate mt-0.5">
                            {order.designType}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {onReorderDesign && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onReorderDesign(order.designType, order.trackingCode);
                              }}
                              className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1.5 rounded-full border border-[#ff3d81] text-[#ff3d81] hover:bg-[#ff3d81] hover:text-white text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors"
                            >
                              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                              <span>{isFr ? 'Recommander' : 'Reorder'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onSelectTrackingCode(order.trackingCode);
                            }}
                            className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            {isFr ? 'Voir le suivi & aperçu' : 'View progress & proof'}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
