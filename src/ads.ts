export interface HouseAd {
  label: Record<'nl' | 'en', string>
  title: Record<'nl' | 'en', string>
  description: Record<'nl' | 'en', string>
  href: string
  action: Record<'nl' | 'en', string>
}

// Replace these house promotions with campaigns and links you own.
export const houseAds: HouseAd[] = [
  {
    label: { nl: 'Advertentie · van de maker', en: 'Creator promotion' },
    title: { nl: 'Gratis converter, zonder gedoe.', en: 'Free conversions. No fuss.' },
    description: {
      nl: 'Bestanden verlaten je apparaat niet. Geen account, geen betaalmuur.',
      en: 'Your files stay on your device. No account, no paywall.',
    },
    href: 'https://github.com/tureluur-ux/tfwb-desk',
    action: { nl: 'Meer over dit project', en: 'About this project' },
  },
  {
    label: { nl: 'Eigen promotie', en: 'Your own promotion' },
    title: { nl: 'Dit is jouw advertentieruimte.', en: 'Your ad space.' },
    description: {
      nl: 'Vervang deze tekst en link in src/ads.ts met je eigen promotie.',
      en: 'Replace this copy and link in src/ads.ts with your own promotion.',
    },
    href: 'https://github.com/tureluur-ux/tfwb-desk',
    action: { nl: 'Stel je advertentie in', en: 'Set up your ad' },
  },
]
