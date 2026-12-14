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

interface ClientAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  clientProfile: ClientProfileDoc | null;
  profileLoading: boolean;
  savedCount: number;
  onRefreshProfile: () => Promise<void>;
  onSelectTrackingCode: (code: string) => void;
  onOpenSavedStyles: () => void;
  onStartBriefWithBrandDna: (dna: string) => void;
}

const STAGE_LABELS: Record<OrderTrackDoc['stage'], string> = {
  received: 'Brief received',
  drafting: 'Designing',
  review: 'First draft ready',
  revisions: 'Final touches',
  ready: 'Delivered',
};

export function ClientAccountModal({
  isOpen,
  onClose,
  user,
  authReady,
  clientProfile,
  profileLoading,
  savedCount,
  onRefreshProfile,
  onSelectTrackingCode,
  onOpenSavedStyles,
  onStartBriefWithBrandDna,
}: ClientAccountModalProps) {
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
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
    >
      <div className="relative w-full max-w-2xl max-h-[90dvh] flex flex-col rounded-2xl bg-white dark:bg-[#1a1850] text-[#1c1a3d] dark:text-[#f1eeff] border border-[#d8d3f5] dark:border-[#2d2a6b] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-[#14123a] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-extrabold truncate">
              Client Account &amp; Cloud Portal
            </h3>
            <p className="text-xs text-[#cfcbff] truncate">
              {user
                ? `${user.email || 'Signed in'} · Orders, Brand DNA & VIP pass synced`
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
                <span>Sign out</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close client portal"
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
                  Create your Smart Don client account
                </h4>
                <p className="mt-2 text-sm text-[#5b5880] dark:text-[#b3afdd] leading-relaxed">
                  One tap with Google creates your personal client portal—your tracking codes, bookmarked flyer styles, Brand DNA, and Don Club VIP pass stay synced on any phone.
                </p>
              </div>

              <button
                type="button"
                disabled={signingIn}
                onClick={handleGoogleSignIn}
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-full bg-[#14123a] hover:bg-[#3a36ff] dark:bg-[#ffb400] dark:hover:bg-[#ff3d81] text-white dark:text-[#14123a] dark:hover:text-white font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{signingIn ? 'Signing in...' : 'Continue with Google'}</span>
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
                    Account display name
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      maxLength={80}
                      placeholder="Your name or business"
                      className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                    />
                    <button
                      type="submit"
                      disabled={savingName}
                      className="inline-flex items-center justify-center min-h-[40px] px-3.5 rounded-xl bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      {nameSaved ? 'Saved' : savingName ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </form>

                {clientProfile && (
                  <div className="rounded-2xl bg-[#14123a] text-white p-4 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ffb400]">
                        <Award className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Synced VIP Pass</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleCopyVip}
                          aria-label="Copy VIP code"
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                        >
                          {vipCopied ? <Check className="w-3.5 h-3.5 text-[#1faa59]" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <a
                          href={buildWhatsAppUrl(
                            `Hello Smart Don, I’m a VIP client (${clientProfile.displayName}) using code ${clientProfile.vipCode}.`,
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Share VIP code on WhatsApp"
                          className="p-1.5 rounded-lg bg-[#1faa59] hover:bg-[#17893f]"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                    <p className="font-mono text-xl font-extrabold tracking-wider text-[#ffb400] tabular-nums">
                      {clientProfile.vipCode}
                    </p>
                  </div>
                )}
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
                    <span>Your synced orders</span>
                  </h4>

                  <button
                    type="button"
                    onClick={() => void onRefreshProfile()}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#3a36ff] dark:text-[#ffb400] hover:underline cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Refresh</span>
                  </button>
                </div>

                <form onSubmit={handleLinkTrackingCode} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                    maxLength={32}
                    placeholder="Link an existing tracking code (e.g. SD-7K4M2)"
                    aria-label="Link tracking code to account"
                    className="flex-1 min-h-[40px] px-3.5 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] font-mono text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#ff3d81]"
                  />
                  <button
                    type="submit"
                    disabled={linkingCode}
                    className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{linkingCode ? 'Adding...' : 'Link code'}</span>
                  </button>
                </form>

                {ordersLoading ? (
                  <p className="text-xs text-[#5b5880] dark:text-[#b3afdd] py-4 text-center">
                    Loading live order milestones...
                  </p>
                ) : orders.length === 0 ? (
                  <p className="text-xs sm:text-sm text-[#5b5880] dark:text-[#b3afdd] py-4 text-center rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28]">
                    No orders linked yet. Submit a brief or link an <span className="font-mono">SD-...</span> code above to track it across devices.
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
                            <span>{STAGE_LABELS[order.stage]}</span>
                          </div>
                          <p className="text-sm font-bold text-[#14123a] dark:text-white truncate mt-0.5">
                            {order.designType}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectTrackingCode(order.trackingCode);
                          }}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          View progress &amp; proof
                        </button>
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
