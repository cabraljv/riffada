/*
 * Where each thing lives. The browser keeps practice data per address, so changing APP_ADDRESS means bringing the data
 * from the old one: see src/old-address.ts and docs/adr/0016. deploy/web/nginx.conf and public/handover.js repeat them.
 */

export const APP_ADDRESS = 'https://app-riffada.cabraljv.dev'
/** The landing page. The app lived here until it moved to its own address. */
export const PAGE_ADDRESS = 'https://riffada.cabraljv.dev'
/** Before the app was called Riffada. */
export const FIRST_ADDRESS = 'https://guitar.cabraljv.dev'
