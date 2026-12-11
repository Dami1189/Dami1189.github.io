/*
 * The ONE place for values the owner must fill in before publishing the Account Switcher pages.
 * Any value that still contains "[" is a PLACEHOLDER and is shown with a dashed outline on the page
 * (links fall back to #download). Fill them in and reload; nothing else needs to change.
 * Read by assets/ls.js: data-site="key" (text), data-href="key" (link), data-mail (mailto of supportEmail).
 */
window.LSW_SITE = {
  version: '0.1.0',
  publisher: 'Dami1189',                         // shown in the footer and privacy policy; replace with a legal name if needed
  price: '[PRICE]',                              // PLACEHOLDER: Pro price, e.g. "$9.99". Keep equal to the Elgato Marketplace price.
  supportEmail: '[SUPPORT_EMAIL]',               // PLACEHOLDER: public support and security contact (the /support/ page has its own hidden-address button)
  repoUrl: 'https://github.com/[OWNER]/[REPO]',  // PLACEHOLDER
  downloadPluginUrl: 'https://github.com/[OWNER]/[REPO]/releases/latest',   // PLACEHOLDER: com.lswitch.login-switcher.streamDeckPlugin asset URL
  downloadSetupUrl: 'https://github.com/[OWNER]/[REPO]/releases/latest',    // PLACEHOLDER: LoginSwitcher-<version>-setup.exe asset URL
  downloadPortableUrl: 'https://github.com/[OWNER]/[REPO]/releases/latest', // PLACEHOLDER: LoginSwitcher-<version>-portable.exe asset URL
  marketplaceFreeUrl: '[MARKETPLACE_FREE_URL]',  // PLACEHOLDER: Elgato Marketplace page of the free plugin
  marketplaceProUrl: '[MARKETPLACE_PRO_URL]',    // PLACEHOLDER: Elgato Marketplace page of the Pro plugin
  trayProUrl: '[TRAY_PRO_STORE_URL]',            // PLACEHOLDER: where the tray app Pro license key is sold
  paymentProvider: '[PAYMENT PROVIDER / MERCHANT OF RECORD]', // PLACEHOLDER: who sells the tray app license key; privacy policy
  releaseDate: '[RELEASE DATE]',                 // PLACEHOLDER: date of release 0.1.0 (changelog)
  privacyDate: '[DATE]'                          // PLACEHOLDER: effective date of the privacy policy
};
