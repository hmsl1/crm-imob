import { useContatoSite } from '../lib/useContatoSite.js'

// Bloco de confiança mostrado na home, antes do rodapé: quem é o responsável, CRECI, área de
// atendimento e Instagram — pra aparecer antes de o visitante precisar rolar até o rodapé.
export default function BlocoConfianca() {
  const contato = useContatoSite()
  if (!contato?.nome_responsavel && !contato?.creci) return null

  const instagram = contato?.instagram_handle ? contato.instagram_handle.replace(/^@/, '') : ''

  return (
    <section className="secao-vitrine">
      <div className="bloco-confianca">
        <span className="bloco-confianca-foto" aria-hidden="true">
          {contato?.foto_responsavel_url ? <img src={contato.foto_responsavel_url} alt="" /> : <IconePessoa />}
        </span>
        <div className="bloco-confianca-texto">
          {contato?.nome_responsavel && <strong>{contato.nome_responsavel}</strong>}
          <p>
            {contato?.creci && <span>CRECI-RJ {contato.creci}</span>}
            {contato?.creci && contato?.area_atendimento && ' · '}
            {contato?.area_atendimento && <span>Atende em {contato.area_atendimento}</span>}
          </p>
          <div className="bloco-confianca-links">
            {instagram && (
              <a href={`https://instagram.com/${instagram}`} target="_blank" rel="noreferrer">
                @{instagram}
              </a>
            )}
            {contato?.google_business_url && (
              <a href={contato.google_business_url} target="_blank" rel="noreferrer">
                Avaliações no Google
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function IconePessoa() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </svg>
  )
}
