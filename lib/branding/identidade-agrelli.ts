/** Nomes da instalação Agrelli reconhecidos para migração à marca AGX 03A aprovada.
 * Uma URL de logo explícita continua soberana; não reconhecer nomes por prefixo.
 */
export function identidadeAgrelli(nome: string, logoUrl: string | null): boolean {
  return !logoUrl && ["agrelli", "agrelli local", "agx media", "agx media llc"].includes(nome.trim().toLowerCase());
}
