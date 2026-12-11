import { useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { SITE_URL, MARCA } from '../config.js'
import { TIPOS_IMOVEL } from '../lib/imovel.js'
import { digitosWhatsapp, linkWhatsapp } from '../lib/format.js'
import { validarWhatsapp } from '../lib/configuracoes.js'
import { useContatoSite } from '../lib/useContatoSite.js'
import { useSeoPagina } from '../lib/seo.js'
import LayoutPublico from './LayoutPublico.jsx'

const TITULO_PAGINA = 'Anuncie ou administre seu imóvel em Araruama e São Pedro da Aldeia | CRZ'
const DESCRICAO_PAGINA =
  'Quer vender, alugar ou só não tem tempo de cuidar do seu imóvel? A CRZ avalia, fotografa, divulga e acompanha tudo até o fechamento.'

const VAZIO = { nome: '', telefone: '', email: '', intencao: '', tipo_imovel: '', cidade: '', bairro: '', mensagem: '' }

const INTENCOES = [
  { id: 'vender', rotulo: 'Quero vender' },
  { id: 'alugar', rotulo: 'Quero alugar' },
  { id: 'administrar', rotulo: 'Quero administrar' },
  { id: 'outro', rotulo: 'Outro' },
]

const CAMINHOS = [
  {
    id: 'vender',
    titulo: 'Quero vender',
    texto: 'Avaliação de preço, fotos, descrição e divulgação ampla, com acompanhamento até a escritura.',
    mensagem: 'Olá, Wallace! Quero vender meu imóvel. Pode me ajudar com avaliação e divulgação?',
    Icone: IconeVender,
  },
  {
    id: 'alugar',
    titulo: 'Quero alugar',
    texto: 'Anúncio, triagem de interessados, contrato e vistoria — do anúncio às chaves na mão.',
    mensagem: 'Olá, Wallace! Quero alugar meu imóvel. Pode me ajudar?',
    Icone: IconeAlugar,
  },
  {
    id: 'administrar',
    titulo: 'Quero administrar',
    texto: 'Já tem inquilino? A CRZ cuida da cobrança, repasse e atendimento, sem você precisar se envolver.',
    mensagem: 'Olá, Wallace! Quero administrar a locação do meu imóvel. Como funciona?',
    Icone: IconeAdministrar,
  },
]

const BENEFICIOS = [
  'Avaliação de preço, fotos e descrição feitas pela CRZ, sem custo de anúncio pra você',
  'Divulgação no site, Instagram, Facebook Marketplace e grupos locais',
  'Triagem dos interessados, agendamento de visitas e acompanhamento até a proposta',
]

const PASSOS = [
  { titulo: 'Você chama no WhatsApp', texto: 'Conta sobre o imóvel: tipo, endereço e o que você precisa.' },
  { titulo: 'A CRZ avalia', texto: 'Preço de mercado e documentação, com retorno honesto sobre o que falta.' },
  { titulo: 'Fotografia e divulgação', texto: 'O imóvel é fotografado, descrito e publicado nos canais da CRZ.' },
  { titulo: 'Visitas e proposta', texto: 'Interessados são triados e as visitas e propostas são acompanhadas até o fechamento.' },
]

// Página "Anuncie ou administre seu imóvel": reúne os três caminhos (vender, alugar, administrar),
// os benefícios do serviço, como funciona e o formulário (com campo de intenção) num lugar só.
export default function Anuncie({ navegar }) {
  const contato = useContatoSite()
  const [form, setForm] = useState(VAZIO)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [enviado, setEnviado] = useState(false)
  useSeoPagina(TITULO_PAGINA, DESCRICAO_PAGINA)

  const whatsapp = contato?.whatsapp ?? null

  const marca = (campo) => ({
    value: form[campo],
    onChange: (e) => setForm((f) => ({ ...f, [campo]: e.target.value })),
  })

  async function enviar(e) {
    e.preventDefault()
    if (!form.nome.trim()) return setErro('Informe seu nome.')
    const erroTelefone = validarWhatsapp(form.telefone)
    if (erroTelefone) return setErro(erroTelefone)
    if (!form.intencao) return setErro('Selecione o que você precisa.')

    setErro('')
    setEnviando(true)
    const { error } = await supabase.from('anuncios_recebidos').insert({
      nome: form.nome.trim(),
      telefone: digitosWhatsapp(form.telefone),
      email: form.email.trim() || null,
      intencao: form.intencao,
      tipo_imovel: form.tipo_imovel || null,
      cidade: form.cidade.trim() || null,
      bairro: form.bairro.trim() || null,
      mensagem: form.mensagem.trim() || null,
    })
    setEnviando(false)
    if (error) return setErro('Não foi possível enviar agora. Tente novamente em instantes.')
    setEnviado(true)
  }

  return (
    <LayoutPublico navegar={navegar} paginaAtiva="anuncie">
      <link rel="canonical" href={`${SITE_URL}/anuncie-seu-imovel`} />

      <section className="pagina-regularizacao pagina-anuncie">
        <section className="regularizacao-hero">
          <span className="hero-slogan">{MARCA.slogan}</span>
          <h1>Anuncie ou administre seu imóvel em Araruama e São Pedro da Aldeia</h1>
          <p className="regularizacao-subtitulo">
            Quer vender, alugar ou só não tem tempo de cuidar do seu imóvel? A CRZ avalia, fotografa, divulga e
            acompanha tudo até o fechamento.
          </p>
        </section>

        <section className="secao-vitrine">
          <h2>Escolha o seu caminho</h2>
          <div className="regularizacao-grade anuncie-caminhos">
            {CAMINHOS.map(({ id, titulo, texto, mensagem, Icone }) => (
              <article className="regularizacao-card" key={id}>
                <span className="regularizacao-card-icone" aria-hidden="true">
                  <Icone />
                </span>
                <h3>{titulo}</h3>
                <p>{texto}</p>
                {whatsapp && (
                  <a className="btn-whatsapp" href={linkWhatsapp(whatsapp, mensagem)} target="_blank" rel="noreferrer">
                    Falar no WhatsApp
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="secao-vitrine">
          <h2>O que a CRZ faz por você</h2>
          <div className="regularizacao-destaques">
            {BENEFICIOS.map((texto) => (
              <div className="regularizacao-destaque" key={texto}>
                <IconeCheck />
                <span>{texto}</span>
              </div>
            ))}
          </div>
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

        <section className="secao-vitrine pagina-anuncie-form">
          <h2>Prefere deixar seus dados?</h2>

          {enviado ? (
            <div className="vazio-grande">
              <p>Recebemos seus dados. Entraremos em contato em breve — obrigado!</p>
            </div>
          ) : (
            <form className="form-contato form-anuncie" onSubmit={enviar} noValidate>
              <label>
                Nome
                <input type="text" required {...marca('nome')} />
              </label>
              <div className="duas">
                <label>
                  WhatsApp
                  <input type="tel" required placeholder="(22) 99999-9999" {...marca('telefone')} />
                </label>
                <label>
                  E-mail (opcional)
                  <input type="email" {...marca('email')} />
                </label>
              </div>
              <label>
                O que você precisa?
                <select required {...marca('intencao')}>
                  <option value="">Selecione</option>
                  {INTENCOES.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.rotulo}
                    </option>
                  ))}
                </select>
              </label>
              <div className="duas">
                <label>
                  Tipo do imóvel (opcional)
                  <select {...marca('tipo_imovel')}>
                    <option value="">Selecione</option>
                    {TIPOS_IMOVEL.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.rotulo}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Cidade (opcional)
                  <input type="text" {...marca('cidade')} />
                </label>
              </div>
              <label>
                Bairro (opcional)
                <input type="text" {...marca('bairro')} />
              </label>
              <label>
                Conte um pouco sobre o imóvel (opcional)
                <textarea rows={3} {...marca('mensagem')} />
              </label>

              {erro && <p className="erro">{erro}</p>}

              <div className="acoes">
                <span className="espaco" />
                <button type="submit" className="primario" disabled={enviando}>
                  {enviando ? 'Enviando…' : 'Enviar'}
                </button>
              </div>
            </form>
          )}
        </section>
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
function IconeVender() {
  return svgBase(
    <>
      <path d="M3 10.5 12 4l9 6.5" />
      <path d="M5 9.5V20h14V9.5" />
      <path d="M9 20v-6h6v6" />
    </>
  )
}
function IconeAlugar() {
  return svgBase(
    <>
      <path d="M12 3v3" />
      <path d="M5 9h14l-1 11H6z" />
      <path d="M9 9a3 3 0 0 1 6 0" />
    </>
  )
}
function IconeAdministrar() {
  return svgBase(
    <>
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 20c0-3.6 3.1-6 7-6s7 2.4 7 6" />
    </>
  )
}
