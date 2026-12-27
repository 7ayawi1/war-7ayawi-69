const COUNTRY_NAMES_AR: Record<string, string> = {
  iq: 'العراق',
  sa: 'السعودية',
  kw: 'الكويت',
  ae: 'الإمارات',
  qa: 'قطر',
  bh: 'البحرين',
  om: 'عُمان',
  ye: 'اليمن',
  jo: 'الأردن',
  sy: 'سوريا',
  lb: 'لبنان',
  ps: 'فلسطين',
  eg: 'مصر',
  ly: 'ليبيا',
  tn: 'تونس',
  dz: 'الجزائر',
  ma: 'المغرب',
  sd: 'السودان',
  so: 'الصومال',
  mr: 'موريتانيا',
  dj: 'جيبوتي',
  tr: 'تركيا',
  ir: 'إيران',
  us: 'الولايات المتحدة',
  gb: 'المملكة المتحدة',
  fr: 'فرنسا',
  de: 'ألمانيا',
  it: 'إيطاليا',
  es: 'إسبانيا',
  pt: 'البرتغال',
  ru: 'روسيا',
  ua: 'أوكرانيا',
  pl: 'بولندا',
  lt: 'ليتوانيا',
  gr: 'اليونان',
  ro: 'رومانيا',
  bg: 'بلغاريا',
  rs: 'صربيا',
  hr: 'كرواتيا',
  hu: 'المجر',
  cz: 'التشيك',
  sk: 'سلوفاكيا',
  at: 'النمسا',
  ch: 'سويسرا',
  nl: 'هولندا',
  be: 'بلجيكا',
  se: 'السويد',
  no: 'النرويج',
  fi: 'فنلندا',
  dk: 'الدنمارك',
  ie: 'أيرلندا',
  ca: 'كندا',
  mx: 'المكسيك',
  br: 'البرازيل',
  ar: 'الأرجنتين',
  cl: 'تشيلي',
  co: 'كولومبيا',
  pe: 'بيرو',
  ve: 'فنزويلا',
  bo: 'بوليفيا',
  ec: 'الإكوادور',
  uy: 'أوروغواي',
  py: 'باراغواي',
  cn: 'الصين',
  jp: 'اليابان',
  kr: 'كوريا الجنوبية',
  in: 'الهند',
  pk: 'باكستان',
  id: 'إندونيسيا',
  my: 'ماليزيا',
  th: 'تايلاند',
  vn: 'فيتنام',
  ph: 'الفلبين',
  au: 'أستراليا',
  nz: 'نيوزيلندا',
  za: 'جنوب أفريقيا',
  ng: 'نيجيريا',
  ke: 'كينيا',
  et: 'إثيوبيا',
  gh: 'غانا',
  il: 'إسرائيل',
  cy: 'قبرص',
  ge: 'جورجيا',
  am: 'أرمينيا',
  az: 'أذربيجان',
  kz: 'كازاخستان',
  uz: 'أوزبكستان',
  af: 'أفغانستان',
  tw: 'تايوان',
  sg: 'سنغافورة',
  ba: 'البوسنة والهرسك',
  al: 'ألبانيا',
  mk: 'مقدونيا الشمالية',
  si: 'سلوفينيا',
  ee: 'إستونيا',
  lv: 'لاتفيا',
  by: 'بيلاروسيا',
  md: 'مولدوفا',
  is: 'آيسلندا',
  cu: 'كوبا',
  do: 'الدومينيكان',
  pa: 'بنما',
  cr: 'كوستاريكا',
};

export function getCountryNameAr(code: string | undefined, fallbackName: string): string {
  if (!code) return fallbackName;
  return COUNTRY_NAMES_AR[code.toLowerCase()] ?? fallbackName;
}

export function getTierLabelAr(tier: string | undefined): string {
  switch ((tier ?? '').toLowerCase()) {
    case 'master':
      return 'ماستر';
    case 'diamond':
      return 'ألماسي';
    case 'platinum':
      return 'بلاتيني';
    case 'gold':
      return 'ذهبي';
    case 'silver':
      return 'فضي';
    case 'bronze':
      return 'برونزي';
    default:
      return tier || 'غير مصنف';
  }
}

export function getPlaystyleLabelAr(mode: string): string {
  switch (mode) {
    case 'war':
      return 'حربي';
    case 'eco':
      return 'ايكو';
    case 'looter':
      return 'لوتر';
    case 'hybrid':
    default:
      return 'هجين';
  }
}
