import { SITE } from '../data/siteData';

export type PortfolioDensity = 'compact' | 'balanced' | 'large';
export type DefaultMockupMode = 'flat' | 'phone' | 'billboard' | 'print';
export type TurnaroundPreference = 'Within 24 hours' | 'Same-day rush' | 'In 2–3 days';
export type OutputFormatPreference =
  | 'Social media'
  | 'Print (A4 / A5)'
  | 'Banner / roll-up'
  | 'Social + Print';

export interface ClientAppSettings {
  textScale: 'standard' | 'large';
  reduceMotion: boolean;
  portfolioDensity: PortfolioDensity;
  defaultMockup: DefaultMockupMode;
  showCardOrderButtons: boolean;
  defaultBusinessName: string;
  defaultPhone: string;
  defaultDeadline: TurnaroundPreference;
  defaultFormatUse: OutputFormatPreference;
  autoIncludeBrandDna: boolean;
}

export const DEFAULT_CLIENT_SETTINGS: ClientAppSettings = {
  textScale: 'standard',
  reduceMotion: false,
  portfolioDensity: 'compact',
  defaultMockup: 'flat',
  showCardOrderButtons: true,
  defaultBusinessName: '',
  defaultPhone: '',
  defaultDeadline: 'Within 24 hours',
  defaultFormatUse: 'Social media',
  autoIncludeBrandDna: true,
};

const SETTINGS_STORAGE_KEY = 'smartdon_client_settings_v1';

export function loadClientSettings(): ClientAppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_CLIENT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ClientAppSettings>;
    return {
      textScale: parsed.textScale === 'large' ? 'large' : 'standard',
      reduceMotion: Boolean(parsed.reduceMotion),
      portfolioDensity:
        parsed.portfolioDensity === 'balanced' || parsed.portfolioDensity === 'large'
          ? parsed.portfolioDensity
          : 'compact',
      defaultMockup:
        parsed.defaultMockup === 'phone' ||
        parsed.defaultMockup === 'billboard' ||
        parsed.defaultMockup === 'print'
          ? parsed.defaultMockup
          : 'flat',
      showCardOrderButtons:
        typeof parsed.showCardOrderButtons === 'boolean'
          ? parsed.showCardOrderButtons
          : true,
      defaultBusinessName:
        typeof parsed.defaultBusinessName === 'string'
          ? parsed.defaultBusinessName.slice(0, 80)
          : '',
      defaultPhone:
        typeof parsed.defaultPhone === 'string' ? parsed.defaultPhone.slice(0, 40) : '',
      defaultDeadline:
        parsed.defaultDeadline === 'Same-day rush' ||
        parsed.defaultDeadline === 'In 2–3 days'
          ? parsed.defaultDeadline
          : 'Within 24 hours',
      defaultFormatUse:
        parsed.defaultFormatUse === 'Print (A4 / A5)' ||
        parsed.defaultFormatUse === 'Banner / roll-up' ||
        parsed.defaultFormatUse === 'Social + Print'
          ? parsed.defaultFormatUse
          : 'Social media',
      autoIncludeBrandDna:
        typeof parsed.autoIncludeBrandDna === 'boolean'
          ? parsed.autoIncludeBrandDna
          : true,
    };
  } catch {
    return DEFAULT_CLIENT_SETTINGS;
  }
}

export function saveClientSettings(settings: ClientAppSettings): void {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

export function downloadStudioVCard(): void {
  const siteUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const vcard = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `FN:${SITE.name}`,
    `ORG:${SITE.fullName}`,
    `TITLE:Graphic Designer (Flyers, Logos, Branding & Print)`,
    `TEL;TYPE=WORK,VOICE:${SITE.phones[0].replace(/\s+/g, '')}`,
    `TEL;TYPE=CELL,VOICE:${SITE.phones[1].replace(/\s+/g, '')}`,
    `ADR;TYPE=WORK:;;${SITE.address};Tamale;;Ghana`,
    siteUrl ? `URL:${siteUrl}` : '',
    `NOTE:${SITE.tagline} Turnaround: 24 hours.`,
    'END:VCARD',
  ]
    .filter(Boolean)
    .join('\r\n');

  const blob = new Blob([vcard], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Smart-Don-Graphics.vcf';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
