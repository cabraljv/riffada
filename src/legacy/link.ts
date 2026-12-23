import { newSave } from './save'

type Obj = Record<string, unknown>
const doc = (x: unknown) => (x && typeof x === 'object' ? newSave(x as Obj) : null)
/** The account this browser is linked to, as the old version stored it. */
export const newLink = ({ id, nome, dentro, enviado, versao, base, pendente }: Obj): Obj =>
  ({ id, name: nome, signedIn: dentro, sent: enviado, version: versao, base: doc(base), pending: doc(pendente) })
