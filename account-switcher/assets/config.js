/*
 * The ONE place for values the owner must fill in before publishing the Account Switcher pages.
 * Any value that still contains "[" is a PLACEHOLDER and is treated as NOT SET: download buttons show "Coming soon", the support e-mail falls back to the support page. Fill them in and reload; nothing else needs to change.
 * Read by assets/ls.js: data-site="key" (text), data-href="key" (link), data-mail (mailto of supportEmail).
 */
window.LSW_SITE = {
  version: '0.1.0',
  publisher: 'Dami1189',                         // shown in the footer and privacy policy; replace with a legal name if needed
  priceShort: 'US$4.99',                         // PROVISIONAL, shown in the Pro card title
  priceEn: 'US$4.99, one-time. No subscription.', // PROVISIONAL (owner decides). Keep equal to the Elgato Marketplace price.
  pricePl: '4,99 USD jednorazowo, bez subskrypcji.', // PROVISIONAL, Polish wording
  supportEmail: '[SUPPORT_EMAIL]',               // PLACEHOLDER: public support and security contact (the /support/ page has its own hidden-address button)
  repoUrl: 'https://github.com/[OWNER]/[REPO]',  // PLACEHOLDER
  downloadPluginUrl: 'https://github.com/[OWNER]/[REPO]/releases/latest',   // PLACEHOLDER: com.dami1189.accountswitcher.streamDeckPlugin asset URL
  marketplaceFreeUrl: '[MARKETPLACE_FREE_URL]',  // PLACEHOLDER: Elgato Marketplace page of the free plugin
  marketplaceProUrl: '[MARKETPLACE_PRO_URL]',    // PLACEHOLDER: Elgato Marketplace page of the Pro plugin
  releaseDate: '[RELEASE DATE]',                 // PLACEHOLDER: date of release 0.1.0 (changelog)
  privacyDate: '[DATE]'                          // PLACEHOLDER: effective date of the privacy policy
};
