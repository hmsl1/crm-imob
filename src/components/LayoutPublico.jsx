import { SiteTopo, SiteRodape } from './SiteCabecalhoRodape.jsx'
import BotaoWhatsappFlutuante from './BotaoWhatsappFlutuante.jsx'

// Moldura comum das páginas públicas: cabeçalho, rodapé e botão flutuante de WhatsApp.
export default function LayoutPublico({ navegar, paginaAtiva = '', children }) {
  return (
    <div className="vitrine">
      <SiteTopo navegar={navegar} paginaAtiva={paginaAtiva} />
      {children}
      <SiteRodape navegar={navegar} />
      <BotaoWhatsappFlutuante />
    </div>
  )
}
