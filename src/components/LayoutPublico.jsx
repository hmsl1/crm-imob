import { useEffect, useState } from 'react'
import { SiteTopo, SiteRodape } from './SiteCabecalhoRodape.jsx'
import AnuncieModal from './AnuncieModal.jsx'
import BotaoWhatsappFlutuante from './BotaoWhatsappFlutuante.jsx'

// Moldura comum das páginas públicas: cabeçalho, rodapé, botão flutuante de WhatsApp e o
// pop-up "Anuncie seu imóvel" (fica fechado até o visitante clicar no botão do cabeçalho, ou em
// qualquer outro botão de "anunciar" do site — esses disparam o evento "abrir-anuncie" em vez de
// precisar receber essa função lá de cima, já que ficam em páginas diferentes do cabeçalho).
export default function LayoutPublico({ navegar, paginaAtiva = '', children }) {
  const [anuncieAberto, setAnuncieAberto] = useState(false)

  useEffect(() => {
    const abrir = () => setAnuncieAberto(true)
    window.addEventListener('abrir-anuncie', abrir)
    return () => window.removeEventListener('abrir-anuncie', abrir)
  }, [])

  return (
    <div className="vitrine">
      <SiteTopo navegar={navegar} paginaAtiva={paginaAtiva} onAnuncie={() => setAnuncieAberto(true)} />
      {children}
      <SiteRodape navegar={navegar} />
      <BotaoWhatsappFlutuante />
      {anuncieAberto && <AnuncieModal onFechar={() => setAnuncieAberto(false)} />}
    </div>
  )
}
