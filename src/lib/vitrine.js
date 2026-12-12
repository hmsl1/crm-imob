// Regras puras da vitrine pública (lista, busca e mensagem de WhatsApp). Sem React nem Supabase.
import { atendeFinalidade, TIPOS_IMOVEL } from './imovel.js'
import { atendeCampo } from './opcoesImoveis.js'
import { moeda } from './format.js'

// Mesmo texto, em qualquer capitalização ou espaçamento, acha o imóvel pelo código ("ca0001", "CA 0001"...)
const chaveCodigo = (v) => String(v ?? '').toUpperCase().replace(/[\s-]+/g, '')

export const buscaEhCodigo = (termo) => /^[A-Z]{2}\d+$/.test(chaveCodigo(termo))

export const CHIPS_FILTRO_VITRINE = [
  { id: 'aceita_financiamento', rotulo: 'Aceita financiamento', tipo: 'campo' },
  { id: 'vista_mar', rotulo: 'Vista mar', tipo: 'campo' },
  { id: 'piscina', rotulo: 'Piscina', tipo: 'carac' },
  { id: 'churrasqueira', rotulo: 'Churrasqueira', tipo: 'carac' },
  { id: 'mobiliado', rotulo: 'Mobiliado', tipo: 'carac' },
  { id: 'area_gourmet', rotulo: 'Área gourmet', tipo: 'carac' },
]

// Filtro por bairro fica fora (é feito com atendeBairro, de bairros.js, que compara por chave normalizada)
export function filtrarVitrine(
  lista = [],
  {
    busca = '',
    finalidade = '',
    tipo = '',
    cidade = '',
    condominio = '',
    valorMin = '',
    valorMax = '',
    quartosMin = '',
    vagasMin = '',
    caracteristicas = [],
    soFavoritos = false,
  } = {},
  favoritosLista = []
) {
  const termo = busca.trim().toLowerCase()
  const codigoBuscado = buscaEhCodigo(busca) ? chaveCodigo(busca) : null
  const min = valorMin !== '' && valorMin !== null && valorMin !== undefined ? Number(valorMin) : null
  const max = valorMax !== '' && valorMax !== null && valorMax !== undefined ? Number(valorMax) : null
  const qMin = quartosMin !== '' && quartosMin !== null && quartosMin !== undefined ? Number(quartosMin) : null
  const vMin = vagasMin !== '' && vagasMin !== null && vagasMin !== undefined ? Number(vagasMin) : null
  const chips = Array.isArray(caracteristicas) ? caracteristicas : []
  const favSet = soFavoritos ? new Set(favoritosLista) : null

  return lista.filter((i) => {
    if (favSet && !favSet.has(i.codigo)) return false
    if (finalidade && !atendeFinalidade(i.finalidade, finalidade)) return false
    if (tipo && i.tipo !== tipo) return false
    if (!atendeCampo(i, 'cidade', cidade)) return false
    if (!atendeCampo(i, 'nome_condominio', condominio)) return false
    if (qMin !== null && (Number(i.dormitorios ?? 0) < qMin)) return false
    if (vMin !== null) {
      const totalVagas = Number(i.vagas_cobertas ?? 0) + Number(i.vagas_descobertas ?? 0)
      if (totalVagas < vMin) return false
    }
    for (const chip of chips) {
      if (chip === 'aceita_financiamento') {
        if (!i.aceita_financiamento) return false
      } else if (chip === 'vista_mar') {
        if (!i.vista_mar) return false
      } else if (!Array.isArray(i.caracteristicas) || !i.caracteristicas.includes(chip)) {
        return false
      }
    }
    if (min !== null || max !== null) {
      const valores = [i.valor_venda, i.valor_aluguel].filter((v) => v !== null && v !== undefined)
      if (valores.length === 0) return false
      const atende = valores.some((v) => (min === null || Number(v) >= min) && (max === null || Number(v) <= max))
      if (!atende) return false
    }
    if (!termo) return true
    if (codigoBuscado) return chaveCodigo(i.codigo) === codigoBuscado
    return [i.titulo, i.bairro, i.cidade, i.nome_condominio].some((v) => v && v.toLowerCase().includes(termo))
  })
}

export const OPCOES_ORDENACAO_VITRINE = [
  { id: 'recentes', rotulo: 'Mais recentes' },
  { id: 'menor_preco', rotulo: 'Menor preço' },
  { id: 'maior_preco', rotulo: 'Maior preço' },
]

// Menor preço do imóvel pra fins de ordenação (venda ou aluguel, o que houver); null fica sempre por último.
function precoDeOrdenacao(imovel) {
  const valores = [imovel.valor_venda, imovel.valor_aluguel].filter((v) => v !== null && v !== undefined)
  return valores.length > 0 ? Math.min(...valores.map(Number)) : null
}

// Ordena a lista já filtrada da vitrine. "recentes" mantém a ordem que já vem do banco (mais novo
// primeiro); os imóveis sem preço informado ficam sempre no fim, em qualquer ordenação por preço.
export function ordenarVitrine(lista = [], ordenacao = 'recentes') {
  if (ordenacao !== 'menor_preco' && ordenacao !== 'maior_preco') return lista
  const comPreco = []
  const semPreco = []
  for (const i of lista) {
    const p = precoDeOrdenacao(i)
    if (p === null) semPreco.push(i)
    else comPreco.push([p, i])
  }
  comPreco.sort((a, b) => (ordenacao === 'menor_preco' ? a[0] - b[0] : b[0] - a[0]))
  return [...comPreco.map(([, i]) => i), ...semPreco]
}

// "Olá, tenho interesse no imóvel CA0001 (Casa no Centro)."
export function mensagemInteresse(imovel) {
  const nome = imovel?.titulo ? ` (${imovel.titulo})` : ''
  return `Olá, tenho interesse no imóvel ${imovel?.codigo ?? ''}${nome}.`
}

// Monta uma frase com o que a pessoa buscou ("imóvel para alugar em São Pedro da Aldeia, 2+
// quartos, até R$ 2.500"), a partir dos mesmos filtros usados em filtrarVitrine, pra avisar o
// corretor no WhatsApp quando a busca não encontrou nada parecido na carteira atual.
export function descricaoDaProcura({
  finalidade = '',
  tipo = '',
  cidade = '',
  bairro = '',
  condominio = '',
  valorMin = '',
  valorMax = '',
  quartosMin = '',
  vagasMin = '',
  caracteristicas = [],
} = {}) {
  const partes = []
  const rotuloTipo = TIPOS_IMOVEL.find((t) => t.id === tipo)?.rotulo
  partes.push(
    [rotuloTipo || 'Imóvel', finalidade === 'venda' ? 'para comprar' : finalidade === 'aluguel' ? 'para alugar' : null]
      .filter(Boolean)
      .join(' ')
  )
  const local = [bairro, cidade].filter(Boolean).join(', ')
  if (local) partes.push(`em ${local}`)
  if (condominio) partes.push(`no condomínio ${condominio}`)
  if (quartosMin) partes.push(`${quartosMin}+ quartos`)
  if (vagasMin) partes.push(`${vagasMin}+ vaga${Number(vagasMin) > 1 ? 's' : ''}`)
  if (valorMin && valorMax) partes.push(`entre ${moeda(valorMin)} e ${moeda(valorMax)}`)
  else if (valorMax) partes.push(`até ${moeda(valorMax)}`)
  else if (valorMin) partes.push(`a partir de ${moeda(valorMin)}`)
  if (Array.isArray(caracteristicas) && caracteristicas.length > 0) {
    const rotulos = caracteristicas.map((id) => CHIPS_FILTRO_VITRINE.find((c) => c.id === id)?.rotulo ?? id)
    partes.push(rotulos.join(', ').toLowerCase())
  }
  return partes.join(', ')
}

// "Olá, Wallace! Não encontrei o que eu procurava no site: imóvel para alugar em São Pedro da
// Aldeia, 2+ quartos, até R$ 2.500. Pode me avisar se aparecer algo parecido?"
export function mensagemProcuraSemResultado(filtros, nomeResponsavel) {
  const saudacao = nomeResponsavel ? `Olá, ${nomeResponsavel.split(' ')[0]}!` : 'Olá!'
  const descricao = descricaoDaProcura(filtros)
  const procura = descricao ? ` Procuro: ${descricao}.` : ''
  return `${saudacao} Não encontrei o que eu procurava no site.${procura} Pode me avisar se aparecer algo parecido?`
}

// Quando o link de um imóvel específico não existe mais (vendido/alugado/removido)
export function mensagemImovelNaoEncontrado(codigo, nomeResponsavel) {
  const saudacao = nomeResponsavel ? `Olá, ${nomeResponsavel.split(' ')[0]}!` : 'Olá!'
  return `${saudacao} Eu procurava o imóvel ${codigo} e não encontrei mais no site. Pode me ajudar a achar algo parecido?`
}

// Título da aba/SEO de um imóvel: "Casa 2 quartos em Araruama — R$ 390.000 | CRZ" (usa o que
// o imóvel tiver preenchido; nunca inventa valor, quarto ou cidade que faltar).
export function tituloSeoImovel(imovel) {
  const tipo = TIPOS_IMOVEL.find((t) => t.id === imovel.tipo)?.rotulo ?? 'Imóvel'
  const quartos = imovel.dormitorios ? `${imovel.dormitorios} quarto${imovel.dormitorios > 1 ? 's' : ''}` : ''
  const local = [imovel.bairro, imovel.cidade].filter(Boolean).join(', ')
  const preco = imovel.valor_venda != null ? moeda(imovel.valor_venda) : imovel.valor_aluguel != null ? `${moeda(imovel.valor_aluguel)}/mês` : ''

  const partes = [[tipo, quartos].filter(Boolean).join(' ')]
  if (local) partes.push(`em ${local}`)
  let titulo = partes.join(' ')
  if (preco) titulo += ` — ${preco}`
  return `${titulo} | CRZ Negócios Imobiliários`
}

// Meta description de um imóvel: resume tipo, local, quartos/área e código, sem inventar dado que falte.
export function descricaoSeoImovel(imovel) {
  const tipo = TIPOS_IMOVEL.find((t) => t.id === imovel.tipo)?.rotulo ?? 'Imóvel'
  const local = [imovel.bairro, imovel.cidade].filter(Boolean).join(', ') || 'Araruama e São Pedro da Aldeia'
  const detalhes = []
  if (imovel.dormitorios) detalhes.push(`${imovel.dormitorios} quarto${imovel.dormitorios > 1 ? 's' : ''}`)
  if (imovel.area_construida) detalhes.push(`${imovel.area_construida}m²`)
  const sufixoDetalhes = detalhes.length > 0 ? `, ${detalhes.join(', ')}` : ''
  return `${tipo} em ${local}${sufixoDetalhes}. Código ${imovel.codigo} · CRZ Negócios Imobiliários.`
}
