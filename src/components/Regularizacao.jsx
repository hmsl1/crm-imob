import { useState } from 'react'
import { SITE_URL } from '../config.js'
import { linkWhatsapp } from '../lib/format.js'
import { useContatoSite } from '../lib/useContatoSite.js'
import { useSeoPagina } from '../lib/seo.js'
import LayoutPublico from './LayoutPublico.jsx'

const TITULO_PAGINA = 'Regularização de Imóveis no RJ | CRZ Negócios Imobiliários'
const DESCRICAO_PAGINA =
  'Documentação para comprar, vender, alugar e regularizar imóveis: certidões, escritura, registro, usucapião e inventário. Fale com a CRZ.'

// Mesma mensagem pré-preenchida em todo botão de WhatsApp desta página.
const MENSAGEM_WHATSAPP =
  'Olá! Quero uma análise documental do meu imóvel. Minha situação: [venda / compra / locação / regularização].'

const DESTAQUES = [
  'Diagnóstico antes de qualquer orçamento',
  'Orçamento por escrito, com honorários separados de custas e impostos',
  'Acompanhamento de cada protocolo, com retorno a cada etapa',
]

const GRUPO_1 = {
  subtitulo: 'Para negociar com segurança',
  servicos: [
    {
      titulo: 'Venda',
      texto:
        'Levantamento da matrícula, certidões do imóvel e dos vendedores e averbações pendentes, para o imóvel chegar ao comprador pronto para escritura e financiamento.',
      Icone: IconeDocumento,
    },
    {
      titulo: 'Compra',
      texto: 'Análise do imóvel e do vendedor, conferência de ônus e dívidas, ITBI, escritura e registro.',
      Icone: IconeLupaDocumento,
    },
    {
      titulo: 'Financiamento e FGTS',
      texto: 'Montagem do dossiê, atendimento às exigências do banco e acompanhamento até a assinatura e o registro do contrato.',
      Icone: IconePercentual,
    },
    {
      titulo: 'Locação',
      texto: 'Contrato, vistoria de entrada e saída, análise cadastral do locatário e da garantia, termo de entrega de chaves.',
      Icone: IconeChave,
    },
  ],
}

const GRUPO_2 = {
  subtitulo: 'Para regularizar',
  servicos: [
    {
      titulo: 'Imóvel sem escritura ou sem registro',
      texto:
        'Análise do contrato particular, da cessão de direitos e do histórico de posse, com indicação do caminho possível: escritura, adjudicação compulsória ou usucapião.',
      Icone: IconePasta,
    },
    {
      titulo: 'Usucapião em cartório',
      texto: 'Via extrajudicial quando o caso atende aos requisitos legais, com ata notarial, planta e memorial descritivo.',
      Icone: IconeCarimbo,
    },
    {
      titulo: 'Retificação de área e averbações',
      texto: 'Correção de metragem e confrontações, averbação de construção e baixa de gravames, com responsável técnico quando exigido.',
      Icone: IconeRegua,
    },
    {
      titulo: 'Imóvel de herança',
      texto: 'Inventário em cartório quando a lei permite, organizado para viabilizar a venda do imóvel.',
      Icone: IconePastaDupla,
    },
  ],
}

const PASSOS = [
  { titulo: 'Análise inicial', texto: 'Você envia os documentos que tiver e nós apontamos a situação do imóvel.' },
  { titulo: 'Diagnóstico e orçamento', texto: 'Você recebe por escrito o que precisa ser feito, a ordem das etapas e os custos previstos.' },
  { titulo: 'Execução e protocolo', texto: 'Reunimos certidões, preparamos os documentos e protocolamos nos cartórios e órgãos.' },
  { titulo: 'Registro e entrega', texto: 'Concluído o registro, você recebe a certidão de matrícula atualizada e a pasta do imóvel.' },
]

const FAQ = [
  {
    p: 'Quanto custa?',
    r: 'Depende do caso. O orçamento separa honorários de custas, emolumentos de cartório e impostos (ITBI ou ITD), que são pagos à parte.',
  },
  {
    p: 'Quanto tempo leva?',
    r: 'Os prazos dependem de cartórios e órgãos públicos. Informamos uma estimativa após o diagnóstico.',
  },
  {
    p: 'Que documentos envio para a análise?',
    r: 'O que você tiver: matrícula, escritura, contrato ou promessa de compra e venda, carnê de IPTU e documentos pessoais.',
  },
  {
    p: 'Contrato de gaveta garante a propriedade?',
    r: 'Ele vale entre as partes, mas a propriedade só se transfere com o registro no cartório de imóveis.',
  },
  {
    p: 'Todo caso se resolve em cartório?',
    r: 'Não. A via extrajudicial exige requisitos legais e, em geral, consenso entre os envolvidos. Quando não é possível, indicamos a via judicial.',
  },
  {
    p: 'Posso vender um imóvel em inventário?',
    r: 'Em muitos casos sim, mas a forma depende da fase do inventário e do acordo entre os herdeiros.',
  },
]

export default function Regularizacao({ navegar }) {
  const contato = useContatoSite()
  const [faqAberta, setFaqAberta] = useState(0)
  useSeoPagina(TITULO_PAGINA, DESCRICAO_PAGINA)

  const whatsapp = contato?.whatsapp ?? null
  const linkWpp = whatsapp ? linkWhatsapp(whatsapp, MENSAGEM_WHATSAPP) : null

  function rolarParaServicos(e) {
    e.preventDefault()
    document.getElementById('servicos')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const jsonLdFaq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((item) => ({
      '@type': 'Question',
      name: item.p,
      acceptedAnswer: { '@type': 'Answer', text: item.r },
    })),
  }

  return (
    <LayoutPublico navegar={navegar} paginaAtiva="regularizacao">
      <link rel="canonical" href={`${SITE_URL}/regularizacao-de-imoveis`} />
      <script type="application/ld+json">{JSON.stringify(jsonLdFaq)}</script>

      <section className="pagina-regularizacao">
        <section className="regularizacao-hero">
          <h1>Documentação em ordem, do primeiro papel ao registro</h1>
          <p className="regularizacao-subtitulo">
            Antes de anunciar, comprar ou alugar, analisamos a documentação do imóvel, mostramos o que falta e cuidamos de
            cada etapa até o cartório.
          </p>
          <div className="hero-cta">
            {linkWpp && (
              <a className="cta-primario" href={linkWpp} target="_blank" rel="noreferrer">
                Pedir análise documental
              </a>
            )}
            <button type="button" className="cta-contorno" onClick={rolarParaServicos}>
              Ver serviços
            </button>
          </div>

          <div className="regularizacao-destaques">
            {DESTAQUES.map((texto) => (
              <div className="regularizacao-destaque" key={texto}>
                <IconeCheck />
                <span>{texto}</span>
              </div>
            ))}
          </div>
        </section>

        <section id="servicos" className="secao-vitrine regularizacao-servicos">
          <h2>Serviços</h2>

          <p className="regularizacao-grupo-subtitulo">{GRUPO_1.subtitulo}</p>
          <div className="regularizacao-grade">
            {GRUPO_1.servicos.map(({ titulo, texto, Icone }) => (
              <article className="regularizacao-card" key={titulo}>
                <span className="regularizacao-card-icone" aria-hidden="true">
                  <Icone />
                </span>
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </article>
            ))}
          </div>

          <p className="regularizacao-grupo-subtitulo">{GRUPO_2.subtitulo}</p>
          <div className="regularizacao-grade">
            {GRUPO_2.servicos.map(({ titulo, texto, Icone }) => (
              <article className="regularizacao-card" key={titulo}>
                <span className="regularizacao-card-icone" aria-hidden="true">
                  <Icone />
                </span>
                <h3>{titulo}</h3>
                <p>{texto}</p>
              </article>
            ))}
          </div>

          <p className="regularizacao-aviso-juridico">
            Usucapião, inventário e adjudicação compulsória exigem advogado. Nesses casos, o serviço jurídico é contratado
            em separado, diretamente com profissional inscrito na OAB.
          </p>
        </section>

        <section className="secao-vitrine regularizacao-passos">
          <h2>Como funciona</h2>
          <ol className="regularizacao-lista-passos">
            {PASSOS.map((passo, i) => (
              <li key={passo.titulo}>
                <span className="regularizacao-passo-numero">{i + 1}</span>
                <div>
                  <strong>{passo.titulo}</strong>
                  <p>{passo.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="secao-vitrine regularizacao-faq">
          <h2>Perguntas frequentes</h2>
          <div className="regularizacao-faq-lista">
            {FAQ.map((item, i) => {
              const aberta = faqAberta === i
              return (
                <div className="regularizacao-faq-item" key={item.p}>
                  <h3>
                    <button
                      type="button"
                      className="regularizacao-faq-pergunta"
                      aria-expanded={aberta}
                      aria-controls={`faq-resposta-${i}`}
                      id={`faq-pergunta-${i}`}
                      onClick={() => setFaqAberta(aberta ? null : i)}
                    >
                      {item.p}
                      <svg className="regularizacao-faq-seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </button>
                  </h3>
                  <div
                    id={`faq-resposta-${i}`}
                    role="region"
                    aria-labelledby={`faq-pergunta-${i}`}
                    className="regularizacao-faq-resposta"
                    hidden={!aberta}
                  >
                    <p>{item.r}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="faixa-cta regularizacao-cta-final">
          <h2>Não sabe por onde começar?</h2>
          <p>Envie a matrícula ou o contrato do imóvel e receba uma análise inicial.</p>
          <div className="acoes">
            {linkWpp && (
              <a className="botao-whatsapp-grande" href={linkWpp} target="_blank" rel="noreferrer">
                Falar no WhatsApp
              </a>
            )}
          </div>
        </section>

        <p className="regularizacao-aviso-rodape">
          CRZ Negócios Imobiliários · CRECI/RJ 108.111. Custas, emolumentos e impostos não estão incluídos nos honorários.
          Prazos dependem de cartórios e órgãos públicos. Os dados enviados são usados apenas para a análise do seu caso.
        </p>
      </section>
    </LayoutPublico>
  )
}

/* ---------- Ícones de linha simples (mesmo estilo dos usados no resto do site) ---------- */
function svgBase(children) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}
function IconeCheck() {
  return svgBase(<path d="M20 6L9 17l-5-5" />)
}
function IconeDocumento() {
  return svgBase(
    <>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6M9 17h6" />
    </>
  )
}
function IconeLupaDocumento() {
  return svgBase(
    <>
      <path d="M13 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7" />
      <path d="M13 3v5h5" />
      <circle cx="15.5" cy="15.5" r="3" />
      <path d="M17.8 17.8L20 20" />
    </>
  )
}
function IconePercentual() {
  return svgBase(
    <>
      <circle cx="7.5" cy="7.5" r="2.5" />
      <circle cx="16.5" cy="16.5" r="2.5" />
      <path d="M17 7L7 17" />
    </>
  )
}
function IconeChave() {
  return svgBase(
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l9-9M16 7l3 3M13 10l2 2" />
    </>
  )
}
function IconePasta() {
  return svgBase(
    <>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M9.5 14.5l2 2 3.5-4" />
    </>
  )
}
function IconeCarimbo() {
  return svgBase(
    <>
      <path d="M9 13h6l1.5 6h-9z" />
      <path d="M10.5 13V8a1.5 1.5 0 0 1 3 0v5" />
      <path d="M12 8V5" />
      <path d="M5 21h14" />
    </>
  )
}
function IconeRegua() {
  return svgBase(
    <>
      <rect x="3" y="9" width="18" height="6" rx="1" transform="rotate(-8 12 12)" />
      <path d="M7 10.5v2M10.5 10v2M14 9.5v2M17.5 9v2" />
    </>
  )
}
function IconePastaDupla() {
  return svgBase(
    <>
      <path d="M3 8a2 2 0 0 1 2-2h3l1.5 2H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M3 8v10" />
    </>
  )
}
