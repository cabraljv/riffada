/** The release that is live, like `v0.4.3`. The deploy build fills it in (.github/workflows); on a developer's computer there is no release. */
export const APP_VERSION: string = import.meta.env.VITE_VERSION || 'local'
