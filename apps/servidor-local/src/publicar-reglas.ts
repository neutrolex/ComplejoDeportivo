// Publica firebase/firestore.rules en el proyecto real: npm run publicar-reglas
import { readFileSync } from 'node:fs'
import { getSecurityRules } from 'firebase-admin/security-rules'
import { iniciarAdmin } from './configuracion.ts'

try {
  const reglas = getSecurityRules(iniciarAdmin())
  const texto = readFileSync('firebase/firestore.rules', 'utf8')
  await reglas.releaseFirestoreRulesetFromSource(texto)
  const publicadas = await reglas.getFirestoreRuleset()
  if (publicadas.source[0]?.content !== texto) throw new Error('Firebase no devolvió las reglas que se enviaron.')
  console.log('Reglas publicadas y comprobadas.')
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
}
