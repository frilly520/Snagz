/**
 * Store logos, served locally from public/logos/ (official wordmarks
 * downloaded from Wikimedia Commons — see public/logos/README.md for
 * sources). The API's store.logo / deal.storeLogo fields point at generic
 * Unsplash photos or offer thumbnails, not store marks, so this map takes
 * precedence everywhere a store is shown. Stores with no local logo return
 * undefined and the caller falls back to initials — never a random photo.
 */

const STORE_LOGO_PATHS: Record<string, string> = {
  aldi: '/logos/aldi.svg',
  amazon: '/logos/amazon.svg',
  'advance-auto-parts': '/logos/advance-auto-parts.svg',
  'bath-and-body-works': '/logos/bath-and-body-works.svg',
  'best-buy': '/logos/best-buy.svg',
  caseys: '/logos/caseys.svg',
  chewy: '/logos/chewy.svg',
  'circle-k': '/logos/circle-k.svg',
  costco: '/logos/costco.svg',
  cvs: '/logos/cvs.svg',
  'dollar-general': '/logos/dollar-general.svg',
  'dollar-tree': '/logos/dollar-tree.svg',
  dominos: '/logos/dominos.svg',
  'epic-games': '/logos/epic-games.svg',
  gog: '/logos/gog.svg',
  'home-depot': '/logos/home-depot.svg',
  'hy-vee': '/logos/hy-vee.svg',
  kohls: '/logos/kohls.svg',
  kroger: '/logos/kroger.svg',
  mcdonalds: '/logos/mcdonalds.svg',
  meijer: '/logos/meijer.svg',
  menards: '/logos/menards.svg',
  'office-depot': '/logos/office-depot.svg',
  'old-navy': '/logos/old-navy.svg',
  'oreilly-auto-parts': '/logos/oreilly-auto-parts.svg',
  petsmart: '/logos/petsmart.svg',
  publix: '/logos/publix.svg',
  'rite-aid': '/logos/rite-aid.svg',
  'sams-club': '/logos/sams-club.svg',
  staples: '/logos/staples.svg',
  target: '/logos/target.svg',
  'tj-maxx': '/logos/tj-maxx.svg',
  'tractor-supply': '/logos/tractor-supply.svg',
  'trader-joes': '/logos/trader-joes.svg',
  ulta: '/logos/ulta.svg',
  walgreens: '/logos/walgreens.svg',
  walmart: '/logos/walmart.svg',
};

// Deal store names that don't slugify to their store slug.
const DEAL_STORE_NAME_TO_SLUG: Record<string, string> = {
  'dollar tree online promotion': 'dollar-tree',
  'epic games store': 'epic-games',
  gog: 'gog',
  costco: 'costco',
  'under armour': '',
};

function slugifyName(name: string): string {
  return (name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function logoForSlug(slug: string | undefined | null): string | undefined {
  if (!slug) return undefined;
  return STORE_LOGO_PATHS[slug];
}

/** Local logo path for a Store record (has slug / id / name), or undefined. */
export function getStoreLogoPath(store: {
  slug?: string;
  id?: string;
  name?: string;
} | null | undefined): string | undefined {
  if (!store) return undefined;
  return (
    logoForSlug(store.slug) ||
    logoForSlug(store.id ? store.id.replace(/^store-/, '') : undefined) ||
    logoForSlug(slugifyName(store.name || ''))
  );
}

/** Local logo path for a Deal (has storeId / storeName), or undefined. */
export function getDealStoreLogoPath(deal: {
  storeId?: string;
  storeName?: string;
} | null | undefined): string | undefined {
  if (!deal) return undefined;
  const byName = DEAL_STORE_NAME_TO_SLUG[(deal.storeName || '').toLowerCase()];
  if (byName !== undefined) return logoForSlug(byName);
  return (
    logoForSlug(deal.storeId ? deal.storeId.replace(/^store-/, '') : undefined) ||
    logoForSlug(slugifyName(deal.storeName || ''))
  );
}
