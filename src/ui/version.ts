/** A release que está no ar, como `v0.4.3`. Quem preenche é o build do deploy (verificar.yml); no computador de quem desenvolve não há release. */
export const EVENT_VERSION: string = import.meta.env.VITE_VERSAO || 'local'
