import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { salvarNomeDoCorretor } from '../lib/corretor.js'
import { ehDono } from '../lib/dashboard.js'
import {
  CHAVE_WHATSAPP_VITRINE,
  CHAVE_NOME_RESPONSAVEL,
  CHAVE_CRECI,
  CHAVE_EMAIL_CONTATO,
  CHAVE_TAGLINE_SITE,
  CHAVE_SOBRE_EMPRESA,
  CHAVE_INSTAGRAM_HANDLE,
  CHAVE_VIDEOS_SITE,
  CHAVE_HERO_IMAGEM_URL,
  validarWhatsapp,
  formatarWhatsapp,
  validarNomeResponsavel,
  validarCreci,
  validarEmailContato,
} from '../lib/configuracoes.js'
import { digitosWhatsapp } from '../lib/format.js'
import { enviarFoto } from '../lib/imagens.js'
import { validarNovaSenha, traduzirErroAuth } from '../lib/senha.js'
import { useFechamentoAnimado } from '../lib/useFechamentoAnimado.js'

const CHAVES_SITE = [
  CHAVE_WHATSAPP_VITRINE,
  CHAVE_NOME_RESPONSAVEL,
  CHAVE_CRECI,
  CHAVE_EMAIL_CONTATO,
  CHAVE_TAGLINE_SITE,
  CHAVE_SOBRE_EMPRESA,
  CHAVE_INSTAGRAM_HANDLE,
  CHAVE_VIDEOS_SITE,
  CHAVE_HERO_IMAGEM_URL,
]

// "Meu perfil": define o nome do corretor desta conta
export default function PerfilModal({ usuario, nomeAtual, onFechar }) {
  const { saindo, fechar } = useFechamentoAnimado()
  const [nome, setNome] = useState(nomeAtual)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [senha, setSenha] = useState({ atual: '', nova: '', confirmacao: '' })
  const [erroSenha, setErroSenha] = useState('')
  const [avisoSenha, setAvisoSenha] = useState('')
  const [trocando, setTrocando] = useState(false)
  const dono = ehDono(usuario.email)
  const [whatsapp, setWhatsapp] = useState('')
  const [nomeResponsavel, setNomeResponsavel] = useState('')
  const [creci, setCreci] = useState('')
  const [emailContato, setEmailContato] = useState('')
  const [erroSite, setErroSite] = useState('')
  const [avisoSite, setAvisoSite] = useState('')
  const [salvandoSite, setSalvandoSite] = useState(false)
  const [taglineSite, setTaglineSite] = useState('')
  const [sobreEmpresa, setSobreEmpresa] = useState('')
  const [instagramHandle, setInstagramHandle] = useState('')
  const [videosSite, setVideosSite] = useState('')
  const [heroImagemUrl, setHeroImagemUrl] = useState('')
  const [enviandoHero, setEnviandoHero] = useState(false)

  useEffect(() => {
    if (!dono) return
    let ativo = true
    supabase
      .from('configuracoes')
      .select('chave, valor')
      .in('chave', CHAVES_SITE)
      .then(({ data }) => {
        if (!ativo || !data) return
        const valor = (chave) => data.find((d) => d.chave === chave)?.valor ?? ''
        setWhatsapp(formatarWhatsapp(valor(CHAVE_WHATSAPP_VITRINE)))
        setNomeResponsavel(valor(CHAVE_NOME_RESPONSAVEL))
        setCreci(valor(CHAVE_CRECI))
        setEmailContato(valor(CHAVE_EMAIL_CONTATO))
        setTaglineSite(valor(CHAVE_TAGLINE_SITE))
        setSobreEmpresa(valor(CHAVE_SOBRE_EMPRESA))
        setInstagramHandle(valor(CHAVE_INSTAGRAM_HANDLE))
        setVideosSite(valor(CHAVE_VIDEOS_SITE))
        setHeroImagemUrl(valor(CHAVE_HERO_IMAGEM_URL))
      })
    return () => {
      ativo = false
    }
  }, [dono])

  async function enviarImagemCapa(e) {
    const arquivo = e.target.files?.[0]
    e.target.value = ''
    if (!arquivo) return
    setErroSite('')
    setEnviandoHero(true)
    try {
      const url = await enviarFoto(arquivo, usuario.id)
      setHeroImagemUrl(url)
    } catch {
      setErroSite('Não foi possível enviar a imagem. Tente outro arquivo.')
    }
    setEnviandoHero(false)
  }

  async function salvarSite(e) {
    e.preventDefault()
    const problema =
      validarWhatsapp(whatsapp) || validarNomeResponsavel(nomeResponsavel) || validarCreci(creci) || validarEmailContato(emailContato)
    if (problema) return setErroSite(problema)
    setErroSite('')
    setAvisoSite('')
    setSalvandoSite(true)
    const { error } = await supabase.from('configuracoes').upsert(
      [
        { chave: CHAVE_WHATSAPP_VITRINE, valor: digitosWhatsapp(whatsapp) },
        { chave: CHAVE_NOME_RESPONSAVEL, valor: nomeResponsavel.trim() },
        { chave: CHAVE_CRECI, valor: creci.trim() },
        { chave: CHAVE_EMAIL_CONTATO, valor: emailContato.trim() },
        { chave: CHAVE_TAGLINE_SITE, valor: taglineSite.trim() },
        { chave: CHAVE_SOBRE_EMPRESA, valor: sobreEmpresa.trim() },
        { chave: CHAVE_INSTAGRAM_HANDLE, valor: instagramHandle.trim().replace(/^@/, '') },
        { chave: CHAVE_VIDEOS_SITE, valor: videosSite.trim() },
        { chave: CHAVE_HERO_IMAGEM_URL, valor: heroImagemUrl.trim() },
      ],
      { onConflict: 'chave' }
    )
    setSalvandoSite(false)
    if (error) return setErroSite(error.message)
    setAvisoSite('Dados do site atualizados.')
  }

  async function salvar(e) {
    e.preventDefault()
    setErro('')
    setSalvando(true)
    const r = await salvarNomeDoCorretor(usuario, nome)
    setSalvando(false)
    if (r.erro) setErro(r.erro)
    else fechar(onFechar)
  }

  // Alterar senha: confirma a senha atual (entrando de novo) e só então grava a nova
  async function trocarSenha(e) {
    e.preventDefault()
    setErroSenha('')
    setAvisoSenha('')
    if (!senha.atual) return setErroSenha('Informe a senha atual.')
    const problema = validarNovaSenha(senha.nova, senha.confirmacao, senha.atual)
    if (problema) return setErroSenha(problema)
    setTrocando(true)
    const { error: erroAtual } = await supabase.auth.signInWithPassword({ email: usuario.email, password: senha.atual })
    if (erroAtual) {
      setTrocando(false)
      return setErroSenha(/invalid login/i.test(erroAtual.message) ? 'A senha atual está incorreta.' : traduzirErroAuth(erroAtual.message))
    }
    const { error } = await supabase.auth.updateUser({ password: senha.nova })
    setTrocando(false)
    if (error) return setErroSenha(traduzirErroAuth(error.message))
    setSenha({ atual: '', nova: '', confirmacao: '' })
    setAvisoSenha('Senha alterada com sucesso.')
  }

  return (
    <div className={'fundo-modal' + (saindo ? ' saindo' : '')} onClick={() => fechar(onFechar)}>
      <div className="modal" role="dialog" aria-modal="true" aria-label="Meu perfil" onClick={(e) => e.stopPropagation()}>
        <div className="modal-topo">
          <h2>Meu perfil</h2>
          <button className="link" onClick={() => fechar(onFechar)} aria-label="Fechar">
            ✕
          </button>
        </div>
        <form onSubmit={salvar} noValidate>
          <label>
            Nome do corretor
            <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Marcos Almeida" autoFocus />
          </label>
          <p className="dica">É o nome que assina as mensagens de WhatsApp e aparece na ficha dos imóveis.</p>
          <label>
            E-mail de acesso
            <input value={usuario.email} disabled />
          </label>
          {erro && <p className="erro">{erro}</p>}
          <div className="acoes">
            <span className="espaco" />
            <button type="button" onClick={() => fechar(onFechar)}>
              Cancelar
            </button>
            <button className="primario" disabled={salvando}>
              {salvando ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </form>

        <form className="troca-senha" onSubmit={trocarSenha} noValidate>
          <h3>Alterar senha</h3>
          <label>
            Senha atual
            <input type="password" autoComplete="current-password" value={senha.atual} onChange={(e) => setSenha({ ...senha, atual: e.target.value })} />
          </label>
          <div className="duas">
            <label>
              Nova senha
              <input type="password" autoComplete="new-password" value={senha.nova} onChange={(e) => setSenha({ ...senha, nova: e.target.value })} />
            </label>
            <label>
              Repita a nova senha
              <input type="password" autoComplete="new-password" value={senha.confirmacao} onChange={(e) => setSenha({ ...senha, confirmacao: e.target.value })} />
            </label>
          </div>
          <p className="dica">Pelo menos 8 caracteres, com letras e números.</p>
          {erroSenha && <p className="erro">{erroSenha}</p>}
          {avisoSenha && <p className="aviso">{avisoSenha}</p>}
          <div className="acoes">
            <span className="espaco" />
            <button disabled={trocando}>{trocando ? 'Alterando…' : 'Alterar senha'}</button>
          </div>
        </form>

        {dono && (
          <form className="troca-senha" onSubmit={salvarSite} noValidate>
            <h3>Dados do site</h3>
            <label>
              WhatsApp que recebe as mensagens dos clientes
              <input type="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="(22) 99999-9999" />
            </label>
            <p className="dica">É para esse número que vai a mensagem quando um cliente clica em "Falar no WhatsApp" no site público.</p>
            <div className="duas">
              <label>
                Nome do responsável
                <input value={nomeResponsavel} onChange={(e) => setNomeResponsavel(e.target.value)} placeholder="Ex.: Wallace Cruz" />
              </label>
              <label>
                CRECI-RJ
                <input value={creci} onChange={(e) => setCreci(e.target.value)} placeholder="Ex.: 108.111" />
              </label>
            </div>
            <label>
              E-mail de contato
              <input type="email" value={emailContato} onChange={(e) => setEmailContato(e.target.value)} />
            </label>
            <p className="dica">Nome, CRECI-RJ e e-mail aparecem no rodapé do site público.</p>

            <label>
              Imagem de capa (Início)
              <input type="file" accept="image/*" onChange={enviarImagemCapa} disabled={enviandoHero} />
            </label>
            {enviandoHero && <p className="dica">Enviando imagem…</p>}
            {heroImagemUrl && (
              <div className="previa-capa">
                <img src={heroImagemUrl} alt="Prévia da imagem de capa" />
              </div>
            )}
            <label>
              Frase de efeito (abaixo da imagem de capa)
              <input value={taglineSite} onChange={(e) => setTaglineSite(e.target.value)} placeholder="Ex.: O imóvel certo, do jeito certo." />
            </label>
            <label>
              Sobre a empresa (opcional)
              <textarea rows={3} value={sobreEmpresa} onChange={(e) => setSobreEmpresa(e.target.value)} placeholder="Deixe em branco para não mostrar essa seção na Início" />
            </label>
            <label>
              Instagram (opcional)
              <input value={instagramHandle} onChange={(e) => setInstagramHandle(e.target.value)} placeholder="Ex.: seuperfil" />
            </label>
            <label>
              Vídeos do YouTube (opcional)
              <textarea rows={2} value={videosSite} onChange={(e) => setVideosSite(e.target.value)} placeholder={'Uma URL por linha, ex.:\nhttps://youtube.com/watch?v=...'} />
            </label>
            <p className="dica">Sobre a empresa, Instagram e vídeos só aparecem no site quando preenchidos.</p>
            {erroSite && <p className="erro">{erroSite}</p>}
            {avisoSite && <p className="aviso">{avisoSite}</p>}
            <div className="acoes">
              <span className="espaco" />
              <button disabled={salvandoSite}>{salvandoSite ? 'Salvando…' : 'Salvar dados do site'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
