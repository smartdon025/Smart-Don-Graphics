import { Check, FileCode2, Printer, Smartphone } from 'lucide-react';
import { AppLang } from '../utils/i18n';

export function FileDeliverablesComparison({ lang = 'en' }: { lang?: AppLang }) {
  const isFr = lang === 'fr';

  const files = [
    {
      icon: Smartphone,
      badge: isFr ? 'Inclus' : 'Included',
      badgeClass: 'bg-[#1faa59]/15 text-[#137a3b] dark:text-[#7ef0a8]',
      title: isFr ? 'HD Social (PNG / JPG)' : 'HD Social File (PNG / JPG)',
      bestFor: isFr
        ? 'WhatsApp, Instagram, Facebook & Statuts'
        : 'WhatsApp, Instagram, Facebook & Status',
      points: isFr
        ? ['Couleurs vives sur téléphone', 'Chargement rapide sans perte nette', 'Format carré ou vertical adapté']
        : ['Vibrant RGB colors for phone screens', 'Fast to share without blurry compression', 'Sized neatly for posts & stories'],
    },
    {
      icon: Printer,
      badge: isFr ? 'Inclus' : 'Included',
      badgeClass: 'bg-[#3a36ff]/15 text-[#3a36ff] dark:text-[#ffb400]',
      title: isFr ? 'PDF Impression (300 DPI)' : 'Print-Ready PDF (300 DPI)',
      bestFor: isFr
        ? 'Flyers, cartes de visite, affiches & bannières'
        : 'Flyers, business cards, posters & banners',
      points: isFr
        ? ['Texte ultra-net à toute échelle', 'Repères et fond perdu 3 mm inclus', 'Accepté par tous les imprimeurs']
        : ['Razor-sharp text for paper & vinyl', '3mm bleed marks prevent cut-off edges', 'Accepted by print shops worldwide'],
    },
    {
      icon: FileCode2,
      badge: isFr ? 'Option' : 'Optional Add-on',
      badgeClass: 'bg-[#ff3d81]/15 text-[#c81e5d] dark:text-[#ff8ab4]',
      title: isFr ? 'Fichier source modifiable' : 'Editable Source File',
      bestFor: isFr
        ? 'Équipes internes, agences & réutilisations'
        : 'In-house teams & future re-edits',
      points: isFr
        ? ['Calques et polices organisés', 'Idéal pour logos et modèles récurrents', 'Disponible sur demande ou en option']
        : ['Organized editable layers & assets', 'Great for logos & reusable templates', 'Available as an estimator add-on'],
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff3d81]">
            {isFr ? 'Qualité garantie' : 'What every file looks like'}
          </p>
          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#14123a] dark:text-white mt-0.5">
            {isFr
              ? 'HD Réseaux vs. PDF Impression vs. Source'
              : 'Social HD vs. Print-Ready PDF vs. Source File'}
          </h3>
        </div>
        <p className="text-xs text-[#5b5880] dark:text-[#b3afdd]">
          {isFr
            ? 'Fini les flyers flous chez l’imprimeur.'
            : 'No more blurry prints or cropped WhatsApp posts.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {files.map(({ icon: Icon, badge, badgeClass, title, bestFor, points }) => (
          <div
            key={title}
            className="rounded-2xl bg-white dark:bg-[#1a1850] border border-[#d8d3f5] dark:border-[#2d2a6b] p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#f4f1ff] dark:bg-[#0e0d28] text-[#14123a] dark:text-[#ffb400]">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${badgeClass}`}>
                  {badge}
                </span>
              </div>
              <div>
                <h4 className="font-display text-lg font-extrabold text-[#14123a] dark:text-white leading-snug">
                  {title}
                </h4>
                <p className="text-xs font-semibold text-[#5b5880] dark:text-[#b3afdd] mt-0.5">
                  {bestFor}
                </p>
              </div>
              <ul className="space-y-2 pt-2 border-t border-[#d8d3f5]/60 dark:border-[#2d2a6b]">
                {points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2 text-xs sm:text-sm text-[#1c1a3d] dark:text-[#e6e3ff]">
                    <Check className="w-3.5 h-3.5 text-[#1faa59] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
