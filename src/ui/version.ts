/** The release that is live, like `v0.4.3`. The deploy build fills it in (.github/workflows); on a developer's computer there is no release. */
export const APP_VERSION: string = import.meta.env.VITE_VERSION || 'local'

/** Where the code of this copy is. The license (AGPL-3.0, section 13) asks a changed version to offer its own, so a fork changes this. */
export const SOURCE_URL = 'https://github.com/cabraljv/riffada'
