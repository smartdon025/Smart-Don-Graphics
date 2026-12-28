import { useState } from 'react';
import { Award, Check, Download, FileText, MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl } from '../data/siteData';
import { AppLang } from '../utils/i18n';

interface CertTheme {
  id: string;
  label: string;
  labelFr: string;
  bgHex: string;
  borderHex: string;
  accentHex: string;
  textHex: string;
}

const CERT_THEMES: CertTheme[] = [
  {
    id: 'royal-gold',
    label: 'Ivory & Gold',
    labelFr: 'Ivoire & Or',
    bgHex: '#fffdf5',
    borderHex: '#14123a',
    accentHex: '#c89116',
    textHex: '#14123a',
  },
  {
    id: 'emerald-crest',
    label: 'Emerald Crest',
    labelFr: 'Émeraude',
    bgHex: '#f6fbf8',
    borderHex: '#0d4a34',
    accentHex: '#c89116',
    textHex: '#0d4a34',
  },
  {
    id: 'navy-honour',
    label: 'Royal Navy',
    labelFr: 'Bleu Royal',
    bgHex: '#14123a',
    borderHex: '#ffb400',
    accentHex: '#ffb400',
    textHex: '#ffffff',
  },
];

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
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

interface CertificatePreviewerSectionProps {
  lang?: AppLang;
  onStartBriefWithContext: (context: string) => void;
}

export function CertificatePreviewerSection({
  lang = 'en',
  onStartBriefWithContext,
}: CertificatePreviewerSectionProps) {
  const isFr = lang === 'fr';
  const [kind, setKind] = useState<'certificate' | 'citation'>('certificate');
  const [themeId, setThemeId] = useState(CERT_THEMES[0].id);
  const [orgName, setOrgName] = useState('Northern Youth Excellence Network');
  const [recipient, setRecipient] = useState('Issahaku Mohammed');
  const [awardTitle, setAwardTitle] = useState('Outstanding Leadership & Service');
  const [reason, setReason] = useState(
    'In recognition of exceptional dedication, community mentorship, and inspiring commitment throughout 2026.',
  );
  const [dateLabel, setDateLabel] = useState('December 2026');
  const [signer, setSigner] = useState('Executive Director');
  const [downloaded, setDownloaded] = useState(false);

  const theme = CERT_THEMES.find((t) => t.id === themeId) ?? CERT_THEMES[0];
  const isDark = theme.id === 'navy-honour';
  const heading =
    kind === 'certificate'
      ? isFr
        ? 'CERTIFICAT D’HONNEUR'
        : 'CERTIFICATE OF EXCELLENCE'
      : isFr
        ? 'CITATION DE RECONNAISSANCE'
        : 'CITATION OF APPRECIATION';

  const handleDownloadCert = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1120;
      canvas.height = 792;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = theme.bgHex;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = theme.borderHex;
      ctx.lineWidth = 10;
      drawRoundedRect(ctx, 28, 28, canvas.width - 56, canvas.height - 56, 18);
      ctx.stroke();

      ctx.strokeStyle = theme.accentHex;
      ctx.lineWidth = 3;
      drawRoundedRect(ctx, 48, 48, canvas.width - 96, canvas.height - 96, 10);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = theme.accentHex;
      ctx.font = '800 20px sans-serif';
      ctx.fillText((orgName.trim() || 'ORGANIZATION').toUpperCase().slice(0, 48), 560, 126);

      ctx.fillStyle = theme.textHex;
      ctx.font = '800 42px sans-serif';
      ctx.fillText(heading, 560, 196);

      ctx.fillStyle = isDark ? '#d8d3f5' : '#5b5880';
      ctx.font = '600 20px sans-serif';
      ctx.fillText(isFr ? 'Est fièrement décerné à' : 'IS PROUDLY PRESENTED TO', 560, 268);

      ctx.fillStyle = theme.accentHex;
      ctx.font = '800 58px sans-serif';
      ctx.fillText((recipient.trim() || 'Recipient Name').slice(0, 32), 560, 352);

      // Underline
      ctx.strokeStyle = theme.accentHex;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(280, 378);
      ctx.lineTo(840, 378);
      ctx.stroke();

      ctx.fillStyle = theme.textHex;
      ctx.font = '700 28px sans-serif';
      ctx.fillText((awardTitle.trim() || 'Excellence Award').slice(0, 46), 560, 444);

      ctx.fillStyle = isDark ? '#cfcbff' : '#4a4770';
      ctx.font = '500 20px sans-serif';
      ctx.fillText((reason.trim() || '').slice(0, 82), 560, 502);

      // Seal circle
      ctx.fillStyle = theme.accentHex;
      ctx.beginPath();
      ctx.arc(560, 628, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isDark ? '#14123a' : '#ffffff';
      ctx.font = '800 18px sans-serif';
      ctx.fillText('SEAL', 560, 635);

      ctx.fillStyle = theme.textHex;
      ctx.font = '700 20px sans-serif';
      ctx.fillText(dateLabel.trim() || '2026', 250, 646);
      ctx.fillText(signer.trim() || 'Director', 870, 646);

      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.5)' : '#7f7aa3';
      ctx.font = '600 15px sans-serif';
      ctx.fillText('Preview draft · Final print-ready design by Smart Don Graphics', 560, 728);

      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `smartdon-${kind}-preview.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setDownloaded(true);
      window.setTimeout(() => setDownloaded(false), 2200);
    } catch {
      // Ignore canvas error
    }
  };

  const summary = `${kind === 'certificate' ? 'Award Certificate' : 'Citation'} design — Org: ${orgName} · Title: ${awardTitle} · Recipient sample: ${recipient} · Theme: ${theme.label}`;
  const waUrl = buildWhatsAppUrl(
    `Hello Smart Don! I previewed a ${kind} design on your website and would like to order the print-ready version (single or bulk names):\n- Organization: ${orgName}\n- Award Title: ${awardTitle}\n- Sample Name: ${recipient}\n- Theme: ${theme.label}`,
  );

  return (
    <section id="certificate-maker" className="py-12 sm:py-16 bg-white/60 dark:bg-[#121034]/60 border-y border-[#d8d3f5]/60 dark:border-[#2d2a6b]/60">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs sm:text-sm font-semibold tracking-[0.14em] uppercase text-[#ff3d81] mb-2 inline-flex items-center gap-1.5">
              <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isFr ? 'Certificats & Citations' : 'Certificate & Citation Previewer'}</span>
            </p>
            <h2 className="font-display text-[clamp(1.9rem,4.2vw,2.9rem)] font-extrabold tracking-tight text-[#14123a] dark:text-white leading-[1.06] [text-wrap:balance]">
              {isFr
                ? 'Prévisualisez vos certificats officiels avant impression'
                : 'Preview award certificates & citations instantly'}
            </h2>
          </div>

          <div className="inline-flex p-1 rounded-full bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] self-start md:self-auto">
            {([
              { id: 'certificate', label: isFr ? 'Certificat' : 'Certificate' },
              { id: 'citation', label: isFr ? 'Citation' : 'Citation' },
            ] as const).map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-pressed={kind === opt.id}
                onClick={() => setKind(opt.id)}
                className={`min-h-[36px] px-4 rounded-full text-xs font-bold cursor-pointer ${
                  kind === opt.id
                    ? 'bg-[#14123a] text-white dark:bg-[#ffb400] dark:text-[#14123a]'
                    : 'text-[#5b5880] dark:text-[#b3afdd]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Live Landscape Certificate Preview */}
        <div
          className="rounded-2xl shadow-2xl p-4 sm:p-6 mb-6"
          style={{
            backgroundColor: theme.bgHex,
            color: theme.textHex,
            border: `6px solid ${theme.borderHex}`,
          }}
        >
          <div
            className="rounded-xl p-5 sm:p-10 text-center space-y-4"
            style={{ border: `2px solid ${theme.accentHex}` }}
          >
            <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em]" style={{ color: theme.accentHex }}>
              {orgName.trim() || 'YOUR ORGANIZATION'}
            </p>
            <h3 className="font-display text-xl sm:text-3xl font-extrabold tracking-wide">
              {heading}
            </h3>
            <p className={`text-[11px] sm:text-xs uppercase tracking-[0.18em] ${isDark ? 'text-[#cfcbff]' : 'text-[#5b5880]'}`}>
              {isFr ? 'Est fièrement décerné à' : 'IS PROUDLY PRESENTED TO'}
            </p>
            <p
              className="font-display text-2xl sm:text-5xl font-extrabold pb-2 border-b-2 inline-block px-4 sm:px-10 break-words max-w-full"
              style={{ color: theme.accentHex, borderColor: theme.accentHex }}
            >
              {recipient.trim() || 'Recipient Name'}
            </p>
            <p className="font-display text-base sm:text-xl font-bold pt-1">
              {awardTitle.trim() || 'Award Title'}
            </p>
            <p className={`text-xs sm:text-sm max-w-[54ch] mx-auto leading-relaxed ${isDark ? 'text-[#e6e3ff]' : 'text-[#4a4770]'}`}>
              {reason}
            </p>

            <div className="pt-5 grid grid-cols-3 items-center gap-2 text-xs">
              <div className="text-left sm:text-center border-t border-current/25 pt-2">
                <p className="font-bold truncate">{dateLabel || 'Date'}</p>
                <p className="text-[11px] opacity-70">{isFr ? 'Date' : 'Date'}</p>
              </div>
              <div className="flex justify-center">
                <span
                  className="inline-flex items-center justify-center w-12 h-12 sm:w-14 sm:h-14 rounded-full font-display font-extrabold text-[11px] shadow-md"
                  style={{ backgroundColor: theme.accentHex, color: isDark ? '#14123a' : '#ffffff' }}
                >
                  <Award className="w-6 h-6" aria-hidden="true" />
                </span>
              </div>
              <div className="text-right sm:text-center border-t border-current/25 pt-2">
                <p className="font-bold truncate">{signer || 'Director'}</p>
                <p className="text-[11px] opacity-70">{isFr ? 'Signature' : 'Authorized By'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Inputs */}
        <div className="rounded-3xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input
              type="text"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              placeholder={isFr ? 'Organisation / École / Église' : 'Organization / School / Church'}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
            />
            <input
              type="text"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              placeholder={isFr ? 'Nom du bénéficiaire' : 'Recipient name'}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
            />
            <input
              type="text"
              value={awardTitle}
              onChange={(e) => setAwardTitle(e.target.value)}
              placeholder={isFr ? 'Titre du prix / certificat' : 'Award title'}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
            />
            <input
              type="text"
              value={dateLabel}
              onChange={(e) => setDateLabel(e.target.value)}
              placeholder={isFr ? 'Date' : 'Date'}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
            />
            <input
              type="text"
              value={signer}
              onChange={(e) => setSigner(e.target.value)}
              placeholder={isFr ? 'Signataire / Titre' : 'Signed by'}
              className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              {CERT_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={themeId === t.id}
                  onClick={() => setThemeId(t.id)}
                  className={`min-h-[36px] px-3 rounded-full border text-xs font-bold cursor-pointer ${
                    themeId === t.id
                      ? 'bg-[#14123a] text-white border-[#14123a] dark:bg-[#ffb400] dark:text-[#14123a]'
                      : 'bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#5b5880] dark:text-[#b3afdd] border-[#d8d3f5] dark:border-[#2d2a6b]'
                  }`}
                >
                  {isFr ? t.labelFr : t.label}
                </button>
              ))}
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                maxLength={140}
                placeholder={isFr ? 'Motif de la distinction' : 'Citation / recognition text'}
                className="w-full min-h-[40px] px-3 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] border border-[#d8d3f5] dark:border-[#2d2a6b] text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleDownloadCert}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full border border-[#d8d3f5] dark:border-[#2d2a6b] bg-[#f4f1ff] dark:bg-[#0e0d28] text-xs sm:text-sm font-bold text-[#14123a] dark:text-white cursor-pointer"
            >
              {downloaded ? <Check className="w-4 h-4 text-[#1faa59]" /> : <Download className="w-4 h-4" />}
              <span>{downloaded ? (isFr ? 'Enregistré !' : 'Saved PNG!') : isFr ? 'Aperçu PNG' : 'Save preview PNG'}</span>
            </button>
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full bg-[#1faa59] hover:bg-[#17893f] text-white text-xs sm:text-sm font-semibold"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isFr ? 'Commander version HD' : 'Order print-ready design'}</span>
            </a>
            <button
              type="button"
              onClick={() => onStartBriefWithContext(summary)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-5 rounded-full bg-[#14123a] dark:bg-[#ffb400] text-white dark:text-[#14123a] text-xs sm:text-sm font-bold cursor-pointer"
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{isFr ? 'Envoyer au brief' : 'Attach to brief'}</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
