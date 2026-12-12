import { useContatoSite } from '../lib/useContatoSite.js'
import { useSeoPagina } from '../lib/seo.js'
import { linkContato, linkPrivacidade } from '../lib/rota.js'
import { SITE_URL } from '../config.js'
import LayoutPublico from './LayoutPublico.jsx'

// Política de privacidade simples: o site só coleta nome, WhatsApp e, opcionalmente, e-mail e
// uma mensagem — pelos formulários de contato e de anunciar imóvel — para retorno comercial.
export default function Privacidade({ navegar }) {
  const contato = useContatoSite()
  useSeoPagina(
    'Política de Privacidade | CRZ Negócios Imobiliários',
    'Como a CRZ Negócios Imobiliários trata os dados enviados pelos formulários do site.'
  )

  return (
    <LayoutPublico navegar={navegar} paginaAtiva="privacidade">
      <link rel="canonical" href={`${SITE_URL}${linkPrivacidade}`} />
      <section className="pagina-contato pagina-privacidade">
        <h1>Política de privacidade</h1>

        <div className="texto-privacidade">
          <p>
            Esta página explica, de forma simples, o que acontece com os dados enviados pelos formulários do site da
            CRZ Negócios Imobiliários.
          </p>

          <h2>O que coletamos</h2>
          <p>
            Quando você usa um dos formulários do site (contato, anunciar ou administrar imóvel), coletamos apenas o
            nome, o telefone/WhatsApp e, quando informados, e-mail e a mensagem que você escreveu.
          </p>

          <h2>Para que usamos</h2>
          <p>
            Usamos esses dados só para entrar em contato com você sobre o que foi pedido: comprar, alugar, vender,
            anunciar ou administrar um imóvel, ou tirar dúvidas.
          </p>

          <h2>Com quem compartilhamos</h2>
          <p>
            Não vendemos nem repassamos seus dados a terceiros. Usamos o WhatsApp para falar com você quando você
            escolhe esse canal, e o e-mail informado em {contato?.email_contato || 'nosso e-mail de contato'} para
            casos enviados por formulário.
          </p>

          <h2>Quanto tempo guardamos</h2>
          <p>
            Guardamos os dados enquanto durar o atendimento e por um tempo razoável depois, para histórico comercial.
            Você pode pedir a remoção a qualquer momento.
          </p>

          <h2>Como pedir a remoção dos seus dados</h2>
          <p>
            Fale com a gente pelo WhatsApp ou pelo e-mail informados na página de{' '}
            <a
              href={linkContato}
              onClick={(e) => {
                e.preventDefault()
                navegar(linkContato)
              }}
            >
              Contato
            </a>{' '}
            e pedimos a exclusão dos seus dados dos nossos registros.
          </p>
        </div>
      </section>
    </LayoutPublico>
  )
}
