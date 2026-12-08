import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { RECURSOS } from '../config.js'
import {
  TIPOS_IMOVEL,
  FINALIDADES,
  STATUS_IMOVEL,
  PADROES,
  PERIODOS_IPTU,
  ESTADOS_IMOVEL,
  POSICOES,
  POSICOES_SOLAR,
  GRUPOS_CARACTERISTICAS,
  PISOS,
  ABAS_IMOVEL,
  temVenda,
  temAluguel,
  ehDestaqueSite,
  alternarDestaqueLista,
  formDoImovel,
  payloadDoForm,
  validarImovel,
} from '../lib/imovel.js'
import { invalidarCache } from '../lib/cache.js'
import { acharImoveisNoMesmoEndereco, acharImoveisNoMesmoEnderecoRemoto, juntarAchados, enderecoMudou } from '../lib/duplicados.js'
import AvisoDuplicado from './AvisoDuplicado.jsx'
import { nomeDoEmail } from '../lib/format.js'
import { enviarFoto, apagarFotos, moverFoto, MAX_FOTOS } from '../lib/imagens.js'
import EditorFoto from './EditorFoto.jsx'
import { useFechamentoAnimado } from '../lib/useFechamentoAnimado.js'
import { lerRascunho, salvarRascunho, limparRascunho, temConteudo } from '../lib/rascunho.js'
import { acharPorTelefone, contarImoveis } from '../lib/proprietario.js'
import { hojeISO } from '../lib/datas.js'
import { gerarDescricaoAutomatica } from '../lib/descricaoAutomatica.js'
import Opcoes from './Opcoes.jsx'
import { useConfirmar } from '../lib/confirmacao.jsx'

const NOVO_CORRETOR = '__novo__'


function SimNao({ rotulo, ...props }) {
  return (
    <label>
      {rotulo}
      <select {...props}>
        <option value="">Não informado</option>
        <option value="sim">Sim</option>
        <option value="nao">Não</option>
      </select>
    </label>
  )
}

function GrupoChecks({ titulo, itens, marcados, onAlternar }) {
  return (
    <fieldset className="grupo">
      <legend>{titulo}</legend>
      <div className="grade-checks">
        {itens.map((item) => (
          <label key={item.id} className="check">
            <input type="checkbox" checked={marcados.includes(item.id)} onChange={() => onAlternar(item.id)} />
            {item.rotulo}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default function ImovelModal({ imovel, usuario, abaInicial, existentes = [], onFechar, onSalvo, onAbrirOutro }) {
  const editando = Boolean(imovel)
  // Novo imóvel: recupera o rascunho salvo automaticamente (se houver). Edição não usa rascunho.
  const [rascunho] = useState(() => (imovel ? null : lerRascunho(usuario.id)))
  const [form, setForm] = useState(() => rascunho?.form ?? formDoImovel(imovel))
  const [aba, setAba] = useState(abaInicial ?? rascunho?.aba ?? 'principal')
  const [trocouAba, setTrocouAba] = useState(false) // liga o fade entre abas depois da primeira troca
  const [corretores, setCorretores] = useState([])
  const [proprietarios, setProprietarios] = useState([])
  const [fotos, setFotos] = useState(rascunho?.fotos ?? imovel?.fotos ?? [])
  const [recuperadoEm, setRecuperadoEm] = useState(rascunho?.salvoEm ?? null)
  const [salvoAutoEm, setSalvoAutoEm] = useState(null)
  const [arrastandoFoto, setArrastandoFoto] = useState(null)
  const [arrastandoArquivo, setArrastandoArquivo] = useState(false)
  const [alvoFoto, setAlvoFoto] = useState(null)
  const [editandoFoto, setEditandoFoto] = useState(null) // url da foto aberta no editor de borrão
  const [novas, setNovas] = useState(rascunho?.novas ?? []) // enviadas e ainda não salvas no imóvel
  const [enviando, setEnviando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')
  const [duplicados, setDuplicados] = useState(null) // imóveis já cadastrados no mesmo endereço
  const { saindo, fechar } = useFechamentoAnimado()
  const confirmar = useConfirmar()

  // Props prontas para os campos (valor + onChange)
  const texto = (nome) => ({
    value: form[nome],
    onChange: (e) => {
      if (nome === 'endereco' || nome === 'bairro' || nome === 'cidade') setDuplicados(null) // o endereço mudou: o aviso não vale mais
      setForm((f) => ({ ...f, [nome]: e.target.value }))
    },
  })
  const marca = (nome) => ({
    checked: form[nome],
    onChange: (e) => setForm((f) => ({ ...f, [nome]: e.target.checked })),
  })
  const alternar = (chave) => (id) =>
    setForm((f) => ({
      ...f,
      [chave]: f[chave].includes(id) ? f[chave].filter((x) => x !== id) : [...f[chave], id],
    }))

  async function gerarDescricao() {
    if (form.comentarios.trim() && !(await confirmar({
      titulo: 'Substituir os comentários?',
      mensagem: 'Já existe um texto neste campo. Gerar a descrição automática vai substituí-lo.',
      textoConfirmar: 'Substituir',
      perigo: false,
    }))) return
    setForm((f) => ({ ...f, comentarios: gerarDescricaoAutomatica(f) }))
  }

  // Salvamento automático do rascunho (só em novo imóvel), logo após cada alteração
  useEffect(() => {
    if (editando) return
    const t = setTimeout(() => {
      if (salvarRascunho(usuario.id, { form, fotos, novas, aba })) setSalvoAutoEm(Date.now())
      else setSalvoAutoEm(null)
    }, 500)
    return () => clearTimeout(t)
  }, [editando, usuario.id, form, fotos, novas, aba])

  // Corretores: carrega a lista; se a conta ainda não tem nenhum, cria o corretor do próprio usuário
  useEffect(() => {
    let ativo = true
    const consultar = () =>
      supabase
        .from('corretores')
        .select('*')
        .eq('owner_id', usuario.id) // só os corretores desta conta (a tabela é legível por todos)
        .eq('ativo', true)
        .order('e_proprio', { ascending: false })
        .order('nome')

    async function carregar() {
      let { data, error } = await consultar()
      if (error) {
        if (ativo) setErro('Não foi possível carregar os corretores: ' + error.message)
        return
      }
      if (data.length === 0) {
        // se duas aberturas simultâneas tentarem criar, o índice único recusa a segunda; ignoramos
        await supabase
          .from('corretores')
          .insert({ nome: nomeDoEmail(usuario.email), email: usuario.email, e_proprio: true })
        ;({ data } = await consultar())
      }
      if (!ativo) return
      const lista = data ?? []
      setCorretores(lista)
      // padrão: o corretor do próprio usuário logado
      setForm((f) => (f.captador_id ? f : { ...f, captador_id: (lista.find((c) => c.e_proprio) ?? lista[0])?.id ?? '' }))
    }
    carregar()
    return () => {
      ativo = false
    }
  }, [usuario.email])

  // Proprietários já cadastrados (a tabela é legível por todos)
  useEffect(() => {
    let ativo = true
    supabase
      .from('proprietarios')
      .select('*')
      .order('nome')
      .then(({ data }) => ativo && setProprietarios(data ?? []))
    return () => {
      ativo = false
    }
  }, [])

  // Escolher um proprietário já cadastrado preenche nome e telefones; "novo" mantém o que está digitado
  function escolherProprietario(id) {
    const p = proprietarios.find((x) => x.id === id)
    setForm((f) =>
      p
        ? { ...f, proprietario_id: p.id, proprietario_nome: p.nome ?? '', proprietario_telefone1: p.telefone1 ?? '', proprietario_telefone2: p.telefone2 ?? '' }
        : { ...f, proprietario_id: '' }
    )
  }

  const imoveisPorProprietario = contarImoveis(existentes)
  const proprietarioVinculado = proprietarios.find((p) => p.id === form.proprietario_id)
  // sem vínculo: avisa se o telefone digitado já é de um proprietário cadastrado
  const mesmoTelefone = form.proprietario_id ? [] : acharPorTelefone(proprietarios, [form.proprietario_telefone1, form.proprietario_telefone2])

  async function escolherCorretor(e) {
    const valor = e.target.value
    if (valor !== NOVO_CORRETOR) {
      setForm((f) => ({ ...f, captador_id: valor }))
      return
    }
    const nome = window.prompt('Nome do novo captador:')?.trim()
    if (!nome) return
    const { data, error } = await supabase.from('corretores').insert({ nome }).select().single()
    if (error) {
      setErro('Não foi possível adicionar o captador: ' + error.message)
      return
    }
    setCorretores((lista) => [...lista, data])
    setForm((f) => ({ ...f, captador_id: data.id }))
  }

  async function adicionarFotos(e) {
    const arquivos = [...e.target.files]
    e.target.value = ''
    await processarArquivos(arquivos)
  }

  // Soltar arquivos arrastados do computador direto na área de fotos (mesma regra do botão "+ Adicionar fotos")
  function soltarArquivos(e) {
    e.preventDefault()
    setArrastandoArquivo(false)
    const arquivos = [...e.dataTransfer.files].filter((a) => a.type.startsWith('image/'))
    if (arquivos.length > 0) processarArquivos(arquivos)
  }

  async function processarArquivos(arquivos) {
    if (arquivos.length === 0) return

    const vagas = MAX_FOTOS - fotos.length
    if (vagas <= 0) {
      setErro(`Limite de ${MAX_FOTOS} fotos por imóvel.`)
      return
    }

    setErro('')
    setEnviando(true)
    const urls = []
    const falhas = []
    for (const arquivo of arquivos.slice(0, vagas)) {
      try {
        urls.push(await enviarFoto(arquivo, usuario.id, { marcaDagua: true }))
      } catch (err) {
        falhas.push(`${arquivo.name}: ${err.message}`)
      }
    }
    setFotos((f) => [...f, ...urls])
    setNovas((n) => [...n, ...urls])
    const avisos = [...falhas]
    if (arquivos.length > vagas) avisos.push(`Só cabem ${MAX_FOTOS} fotos; as extras foram ignoradas.`)
    if (avisos.length) setErro(avisos.join(' '))
    setEnviando(false)
  }

  function removerFoto(url) {
    setFotos((f) => f.filter((u) => u !== url))
    // foto enviada agora e descartada: some do Storage na hora.
    // Foto que já estava salva só é apagada quando o imóvel for salvo.
    if (novas.includes(url)) {
      setNovas((n) => n.filter((u) => u !== url))
      apagarFotos([url]).catch(() => {})
    }
  }

  // Reordenar: arrastar uma miniatura para cima de outra, ou usar as setas (funciona no teclado e no celular)
  function moverFotoPara(de, para) {
    setFotos((f) => moverFoto(f, de, para))
  }

  function tornarCapa(url) {
    setFotos((f) => [url, ...f.filter((u) => u !== url)])
  }

  // Foto borrada no editor: troca a URL na lista. Se a foto editada já era nova (enviada nesta
  // sessão, ainda não salva no imóvel), apaga a antiga do Storage na hora, igual ao "remover foto".
  // Se era uma foto já salva do imóvel, deixa o arquivo antigo pra trás: só vai sumir do Storage
  // quando o imóvel for salvo de fato (mesma regra de "removidas" usada ao excluir uma foto salva).
  function aplicarFotoEditada(urlAntiga, urlNova) {
    setFotos((f) => f.map((u) => (u === urlAntiga ? urlNova : u)))
    if (novas.includes(urlAntiga)) {
      setNovas((n) => [...n.filter((u) => u !== urlAntiga), urlNova])
      apagarFotos([urlAntiga]).catch(() => {})
    } else {
      setNovas((n) => [...n, urlNova])
    }
    setEditandoFoto(null)
  }

  async function descartarRascunho() {
    const ok = await confirmar({
      titulo: 'Descartar cadastro',
      mensagem: 'Descartar este cadastro? O que você preencheu e as fotos enviadas serão apagados.',
      textoConfirmar: 'Descartar',
    })
    if (!ok) return
    limparRascunho(usuario.id)
    setForm((f) => ({ ...formDoImovel(null), captador_id: f.captador_id }))
    setRecuperadoEm(null)
    setSalvoAutoEm(null)
    setAba('principal')
    if (novas.length) apagarFotos(novas).catch(() => {})
    setFotos([])
    setNovas([])
  }

  // Fechar (✕, fora da janela ou Cancelar). Em imóvel novo com conteúdo, pede confirmação antes de perder o cadastro.
  async function cancelar() {
    if (!editando && temConteudo(form, fotos)) {
      const ok = await confirmar({
        titulo: 'Descartar cadastro',
        mensagem: 'Descartar este cadastro? O que você preencheu e as fotos enviadas serão apagados.',
        textoConfirmar: 'Descartar',
      })
      if (!ok) return
    }
    if (!editando) limparRascunho(usuario.id)
    if (novas.length) await apagarFotos(novas).catch(() => {})
    fechar(onFechar)
  }

  // Fecha mantendo o rascunho (e as fotos já enviadas) para continuar depois
  function fecharMantendoRascunho() {
    salvarRascunho(usuario.id, { form, fotos, novas, aba })
    fechar(onFechar)
  }

  async function salvar(e, ignorarDuplicados = false) {
    e?.preventDefault()
    setErro('')

    const problema = validarImovel(form)
    if (problema) {
      setAba(problema.aba)
      setErro(problema.mensagem)
      return
    }

    // outro imóvel no mesmo endereço exato: avisa antes de gravar (só se o endereço é novo ou mudou)
    if (!ignorarDuplicados && enderecoMudou(imovel, form)) {
      const locais = acharImoveisNoMesmoEndereco(existentes, form, imovel?.id)
      const remotos = await acharImoveisNoMesmoEnderecoRemoto(supabase, form, imovel?.id)
      const achados = juntarAchados(locais, remotos)
      if (achados.length) {
        setAba('principal')
        setDuplicados(achados)
        return
      }
    }
    setDuplicados(null)

    setSalvando(true)
    const payload = { ...payloadDoForm(form), fotos }
    const { error } = editando
      ? await supabase.from('imoveis').update(payload).eq('id', imovel.id)
      : await supabase.from('imoveis').insert(payload)
    setSalvando(false)

    if (error) {
      setErro(error.message)
      return
    }

    if (!editando) limparRascunho(usuario.id)
    invalidarCache('vitrine:')
    const removidas = (imovel?.fotos ?? []).filter((u) => !fotos.includes(u))
    if (removidas.length) apagarFotos(removidas).catch(() => {})
    fechar(onSalvo)
  }

  async function excluir() {
    const ok = await confirmar({
      titulo: 'Excluir imóvel',
      mensagem: `Excluir o imóvel "${imovel.titulo}"? As fotos também serão apagadas.`,
      textoConfirmar: 'Excluir',
    })
    if (!ok) return
    const { error } = await supabase.from('imoveis').delete().eq('id', imovel.id)
    if (error) {
      setErro(error.message)
      return
    }
    invalidarCache('vitrine:')
    if (imovel.fotos?.length) apagarFotos(imovel.fotos).catch(() => {})
    fechar(onSalvo)
  }

  return (
    <div className={'fundo-modal' + (saindo ? ' saindo' : '')} onClick={cancelar}>
      <div className={'modal largo' + (trocouAba ? ' anima-abas' : '')} role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="modal-topo">
          <h2>{editando ? 'Editar imóvel' : 'Novo imóvel'}</h2>
          <button className="link" onClick={cancelar} aria-label="Fechar">
            ✕
          </button>
        </div>

        {!editando && recuperadoEm && (
          <div className="rascunho-aviso" role="status">
            <span>Rascunho recuperado (salvo em {new Date(recuperadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}).</span>
            <button type="button" className="link pequeno" onClick={descartarRascunho}>
              Descartar e começar do zero
            </button>
          </div>
        )}

        <div className="abas" role="tablist">
          {ABAS_IMOVEL.map((a) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={aba === a.id}
              className={aba === a.id ? 'ativa' : ''}
              onClick={() => (setTrocouAba(true), setAba(a.id))}
            >
              {a.rotulo}
            </button>
          ))}
        </div>

        {/* noValidate: a validação é feita em validarImovel(), que também leva você até a aba com o problema */}
        <form onSubmit={salvar} noValidate>
          {aba === 'principal' && (
            <>
              <section className="secao">
                <h3>Proprietário</h3>
                {proprietarios.length > 0 && (
                  <label>
                    Proprietário cadastrado
                    <select value={form.proprietario_id} onChange={(e) => escolherProprietario(e.target.value)}>
                      <option value="">Novo proprietário (preencha abaixo)</option>
                      {proprietarios.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nome}
                          {p.telefone1 ? ` · ${p.telefone1}` : ''} ({imoveisPorProprietario[p.id] ?? 0} {(imoveisPorProprietario[p.id] ?? 0) === 1 ? 'imóvel' : 'imóveis'})
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label>
                  Nome do proprietário *
                  <input {...texto('proprietario_nome')} autoComplete="off" />
                </label>
                <div className="duas">
                  <label>
                    Telefone 1 *
                    <input type="tel" {...texto('proprietario_telefone1')} placeholder="(22) 99999-9999" />
                  </label>
                  <label>
                    Telefone 2
                    <input type="tel" {...texto('proprietario_telefone2')} />
                  </label>
                </div>
                <p className="dica">Informe pelo menos um telefone.</p>
                {proprietarioVinculado && (
                  <p className="dica" role="status">
                    Proprietário já cadastrado: nome e telefones alterados aqui valem para todos os imóveis dele ({imoveisPorProprietario[proprietarioVinculado.id] ?? 0}).
                  </p>
                )}
                {mesmoTelefone.length > 0 && (
                  <div className="aviso-proprietario" role="status">
                    <span>
                      Este telefone já é de <strong>{mesmoTelefone[0].nome}</strong> ({imoveisPorProprietario[mesmoTelefone[0].id] ?? 0}{' '}
                      {(imoveisPorProprietario[mesmoTelefone[0].id] ?? 0) === 1 ? 'imóvel' : 'imóveis'}).
                    </span>
                    <button type="button" className="pequeno" onClick={() => escolherProprietario(mesmoTelefone[0].id)}>
                      Usar este proprietário
                    </button>
                  </div>
                )}
              </section>

              <section className="secao">
                <h3>Imóvel</h3>
                <label>
                  Título
                  <input {...texto('titulo')} placeholder="Opcional. Se vazio, é gerado (ex.: Apartamento em Centro)" />
                </label>
                <div className="tres">
                  <label>
                    Tipo
                    <select {...texto('tipo')}>
                      <Opcoes lista={TIPOS_IMOVEL} />
                    </select>
                  </label>
                  <label>
                    Finalidade
                    <select {...texto('finalidade')}>
                      <Opcoes lista={FINALIDADES} />
                    </select>
                  </label>
                  <label>
                    Disponibilidade
                    <select {...texto('status')}>
                      <Opcoes lista={STATUS_IMOVEL} />
                    </select>
                  </label>
                </div>
                <label className="check">
                  <input type="checkbox" {...marca('publicar_no_site')} />
                  Mostrar no site da imobiliária
                </label>
                {RECURSOS.destaqueManualCapa && (
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={ehDestaqueSite(form)}
                      onChange={() =>
                        setForm((f) => ({ ...f, caracteristicas: alternarDestaqueLista(f.caracteristicas) }))
                      }
                    />
                    ★ Destacar na capa do site (Imóveis selecionados)
                  </label>
                )}
                <label>
                  Endereço (rua e número)
                  <input {...texto('endereco')} placeholder="Ex.: Rua das Flores, 123" />
                </label>
                <div className="duas">
                  <label>
                    Bairro
                    <input {...texto('bairro')} />
                  </label>
                  <label>
                    Cidade
                    <input {...texto('cidade')} />
                  </label>
                </div>
                <label>
                  Condomínio (opcional)
                  <input {...texto('nome_condominio')} placeholder="Ex.: Porto Seguro" />
                </label>
                <label>
                  Data de captação
                  <input type="date" {...texto('captado_em')} max={hojeISO()} />
                </label>
                <label>
                  Captador
                  <select value={form.captador_id} onChange={escolherCorretor}>
                    {corretores.length === 0 && <option value="">Carregando…</option>}
                    {corretores.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                        {c.e_proprio ? ' (você)' : ''}
                      </option>
                    ))}
                    <option value={NOVO_CORRETOR}>+ Adicionar captador…</option>
                  </select>
                </label>
              </section>

              <section className="secao">
                <h3>Valores e condições</h3>
                {(temVenda(form.finalidade) || temAluguel(form.finalidade)) && (
                  <div className="duas">
                    {temVenda(form.finalidade) && (
                      <label>
                        Valor de venda (R$) *
                        <input type="number" min="0" step="0.01" {...texto('valor_venda')} />
                      </label>
                    )}
                    {temAluguel(form.finalidade) && (
                      <label>
                        Valor do aluguel mensal (R$) *
                        <input type="number" min="0" step="0.01" {...texto('valor_aluguel')} />
                      </label>
                    )}
                  </div>
                )}
                <div className="tres">
                  <label>
                    Condomínio (R$/mês)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      {...texto('valor_condominio')}
                      disabled={form.sem_condominio}
                    />
                  </label>
                  <label>
                    IPTU (R$)
                    <input
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      {...texto('valor_iptu')}
                      disabled={form.sem_iptu}
                    />
                  </label>
                  <label>
                    IPTU: valor
                    <select {...texto('iptu_periodo')} disabled={form.sem_iptu}>
                      <Opcoes lista={PERIODOS_IPTU} vazio="Selecione" />
                    </select>
                  </label>
                </div>
                <label className="check">
                  <input type="checkbox" {...marca('sem_condominio')} />
                  Imóvel sem condomínio
                </label>
                <label className="check">
                  <input type="checkbox" {...marca('sem_iptu')} />
                  Imóvel sem IPTU
                </label>
                <div className="tres">
                  <label>
                    Padrão do imóvel
                    <select {...texto('padrao')}>
                      <Opcoes lista={PADROES} vazio="Não informado" />
                    </select>
                  </label>
                  <SimNao rotulo="Aceita financiamento" {...texto('aceita_financiamento')} />
                  <SimNao rotulo="Exclusividade" {...texto('exclusividade')} />
                </div>
                {form.exclusividade === 'sim' && (
                  <label>
                    Exclusividade vence em
                    <input type="date" {...texto('exclusividade_ate')} />
                    <span className="dica">Você é avisado na Agenda 30 dias antes do vencimento.</span>
                  </label>
                )}
                <label className="check">
                  <input type="checkbox" {...marca('chave_com_proprietario')} />
                  Chave com o proprietário
                </label>
              </section>
            </>
          )}

          {aba === 'detalhes' && (
            <>
              <section className="secao">
                <h3>Situação e posição</h3>
                <div className="quatro">
                  <label>
                    Situação do imóvel
                    <select {...texto('estado_imovel')}>
                      <Opcoes lista={ESTADOS_IMOVEL} vazio="Não informado" />
                    </select>
                  </label>
                  <label>
                    Posição
                    <select {...texto('posicao')}>
                      <Opcoes lista={POSICOES} vazio="Não informado" />
                    </select>
                  </label>
                  <label>
                    Posição solar
                    <select {...texto('posicao_solar')}>
                      <Opcoes lista={POSICOES_SOLAR} vazio="Não informado" />
                    </select>
                  </label>
                  <SimNao rotulo="Vista mar" {...texto('vista_mar')} />
                </div>
              </section>

              <section className="secao">
                <h3>Áreas</h3>
                <div className="duas">
                  <label>
                    Área do terreno (m²)
                    <input type="number" min="0" step="0.01" {...texto('area_terreno')} />
                  </label>
                  <label>
                    Área construída (m²)
                    <input type="number" min="0" step="0.01" {...texto('area_construida')} />
                  </label>
                </div>
              </section>

              <section className="secao">
                <h3>Cômodos e vagas</h3>
                <div className="tres">
                  <label>
                    Dormitórios
                    <input type="number" min="0" step="1" {...texto('dormitorios')} />
                  </label>
                  <label>
                    Suítes
                    <input type="number" min="0" step="1" {...texto('suites')} />
                  </label>
                  <label>
                    Banheiros
                    <input type="number" min="0" step="1" {...texto('banheiros')} />
                  </label>
                </div>
                <div className="tres">
                  <label>
                    Salas
                    <input type="number" min="0" step="1" {...texto('salas')} />
                  </label>
                  <label>
                    Vagas cobertas
                    <input type="number" min="0" step="1" {...texto('vagas_cobertas')} />
                  </label>
                  <label>
                    Vagas descobertas
                    <input type="number" min="0" step="1" {...texto('vagas_descobertas')} />
                  </label>
                </div>
              </section>

              <section className="secao">
                <h3>Prédio</h3>
                <label className="check">
                  <input type="checkbox" {...marca('elevador')} />
                  Elevador
                </label>
                {form.elevador && (
                  <div className="duas">
                    <label>
                      Nº de andares do prédio
                      <input type="number" min="0" step="1" {...texto('andares_predio')} />
                    </label>
                    <label>
                      Andar do imóvel
                      <input type="number" min="0" step="1" {...texto('andar_imovel')} />
                    </label>
                  </div>
                )}
              </section>
            </>
          )}

          {aba === 'caracteristicas' && (
            <>
              {GRUPOS_CARACTERISTICAS.map((grupo) => (
                <GrupoChecks
                  key={grupo.id}
                  titulo={grupo.titulo}
                  itens={grupo.itens}
                  marcados={form.caracteristicas}
                  onAlternar={alternar('caracteristicas')}
                />
              ))}
              <GrupoChecks
                titulo="Tipo de piso (marque todos que existem)"
                itens={PISOS}
                marcados={form.pisos}
                onAlternar={alternar('pisos')}
              />
            </>
          )}

          {aba === 'fotos' && (
            <>
              <div
                className={'fotos' + (arrastandoArquivo ? ' arrastando-arquivo' : '')}
                onDragOver={(e) => {
                  if (!e.dataTransfer.types.includes('Files')) return
                  e.preventDefault()
                  setArrastandoArquivo(true)
                }}
                onDragLeave={() => setArrastandoArquivo(false)}
                onDrop={soltarArquivos}
              >
                <span className="rotulo-fotos">
                  Fotos ({fotos.length}/{MAX_FOTOS}). A primeira é a capa. Arraste fotos do computador para cá, ou arraste as miniaturas para reordenar
                </span>
                {fotos.length > 0 && (
                  <div className="fotos-grade">
                    {fotos.map((url, idx) => (
                      <div
                        className={'miniatura' + (arrastandoFoto === idx ? ' arrastando' : '') + (alvoFoto === idx && arrastandoFoto !== idx ? ' alvo' : '')}
                        key={url}
                        draggable
                        onDragStart={(e) => {
                          setArrastandoFoto(idx)
                          e.dataTransfer.effectAllowed = 'move'
                        }}
                        onDragOver={(e) => {
                          e.preventDefault()
                          setAlvoFoto(idx)
                        }}
                        onDrop={(e) => {
                          e.preventDefault()
                          if (arrastandoFoto !== null) moverFotoPara(arrastandoFoto, idx)
                          setArrastandoFoto(null)
                          setAlvoFoto(null)
                        }}
                        onDragEnd={() => {
                          setArrastandoFoto(null)
                          setAlvoFoto(null)
                        }}
                      >
                        <img src={url} alt={`Foto ${idx + 1}`} loading="lazy" draggable={false} />
                        <div className="mover-foto">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moverFotoPara(idx, idx - 1)}
                            aria-label={`Mover foto ${idx + 1} para a esquerda`}
                          >
                            ◀
                          </button>
                          <button
                            type="button"
                            disabled={idx === fotos.length - 1}
                            onClick={() => moverFotoPara(idx, idx + 1)}
                            aria-label={`Mover foto ${idx + 1} para a direita`}
                          >
                            ▶
                          </button>
                        </div>
                        {idx === 0 ? (
                          <span className="capa-selo">Capa</span>
                        ) : (
                          <button type="button" className="tornar-capa" onClick={() => tornarCapa(url)}>
                            Tornar capa
                          </button>
                        )}
                        <button
                          type="button"
                          className="editar-foto"
                          onClick={() => setEditandoFoto(url)}
                          aria-label={`Borrar placa ou detalhe na foto ${idx + 1}`}
                          title="Borrar placa ou outro detalhe"
                        >
                          🖌️
                        </button>
                        <button
                          type="button"
                          className="remover"
                          onClick={() => removerFoto(url)}
                          aria-label={`Remover foto ${idx + 1}`}
                        >
                          ✕
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <label className="botao-arquivo">
                  {enviando ? 'Enviando…' : '+ Adicionar fotos'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={enviando || fotos.length >= MAX_FOTOS}
                    onChange={adicionarFotos}
                  />
                </label>
              </div>

              <label>
                <span className="rotulo-com-acao">
                  Comentários
                  <button type="button" className="link gerar-descricao" onClick={gerarDescricao}>
                    ✨ Gerar descrição automática
                  </button>
                </span>
                <textarea rows={6} {...texto('comentarios')} placeholder="Observações livres sobre o imóvel" />
              </label>
            </>
          )}

          {erro && <p className="erro">{erro}</p>}

          {duplicados?.length > 0 && (
            <AvisoDuplicado
              titulo={duplicados.length === 1 ? 'Já existe um imóvel cadastrado neste endereço' : 'Já existem imóveis cadastrados neste endereço'}
              itens={duplicados.map((i) => ({
                id: i.id,
                principal: i.titulo,
                detalhe: [i.endereco, i.bairro, i.owner_id && i.owner_id !== usuario.id ? 'cadastrado por outro usuário' : null].filter(Boolean).join(' · '),
              }))}
              onAbrir={onAbrirOutro ? (id) => fechar(() => onAbrirOutro(id)) : undefined}
              onCorrigir={() => setDuplicados(null)}
              onSalvarMesmoAssim={() => salvar(null, true)}
              salvando={salvando}
            />
          )}

          <div className="acoes">
            {editando && (
              <button type="button" className="perigo" onClick={excluir}>
                Excluir
              </button>
            )}
            <span className="espaco" />
            {!editando && salvoAutoEm && <span className="auto-salvo">Rascunho salvo automaticamente</span>}
            {!editando && salvoAutoEm && (
              <button type="button" onClick={fecharMantendoRascunho}>
                Continuar depois
              </button>
            )}
            <button type="button" onClick={cancelar}>
              {!editando && salvoAutoEm ? 'Descartar' : 'Cancelar'}
            </button>
            <button className="primario" disabled={salvando || enviando}>
              {salvando ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </form>
      </div>
      {editandoFoto && (
        <div onClick={(e) => e.stopPropagation()}>
          <EditorFoto
            url={editandoFoto}
            donoId={usuario.id}
            onCancelar={() => setEditandoFoto(null)}
            onSalvo={(urlNova) => aplicarFotoEditada(editandoFoto, urlNova)}
          />
        </div>
      )}
    </div>
  )
}
