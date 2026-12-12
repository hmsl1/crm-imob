// Rota do site: painel (CRM, atrás de login) ou site público (Início, Imóveis, um imóvel e Contato).
// Sem biblioteca de rotas: só olha o caminho e a busca da URL (compatível com qualquer host estático).
const PREFIXO_PAINEL = '/painel'
const PREFIXO_VITRINE = '/imoveis'

const texto = (sp, chave) => sp.get(chave)?.trim() ?? ''

export function rotaDoCaminho(pathname = '/', search = '') {
  const p = (pathname || '/').replace(/\/+$/, '') || '/'
  if (p === PREFIXO_PAINEL || p.startsWith(PREFIXO_PAINEL + '/')) return { pagina: 'painel' }

  const mImovel = /^\/imoveis\/([^/]+)$/.exec(p)
  if (mImovel) return { pagina: 'imovel', codigo: decodeURIComponent(mImovel[1]).trim().toUpperCase() }

  if (p === '/contato') {
    const sp = new URLSearchParams(search)
    return { pagina: 'contato', imovelCodigo: texto(sp, 'imovel'), imovelTitulo: texto(sp, 'titulo') }
  }

  if (p === '/regularizacao-de-imoveis') return { pagina: 'regularizacao' }

  if (p === '/anuncie-seu-imovel') return { pagina: 'anuncie' }

  if (p === '/politica-de-privacidade') return { pagina: 'privacidade' }

  if (p === '/imoveis-em-araruama') {
    return { pagina: 'vitrine', filtros: { cidade: 'Araruama' }, cidadeSeo: 'Araruama' }
  }
  if (p === '/imoveis-em-sao-pedro-da-aldeia') {
    return { pagina: 'vitrine', filtros: { cidade: 'São Pedro da Aldeia' }, cidadeSeo: 'São Pedro da Aldeia' }
  }

  if (p === PREFIXO_VITRINE) {
    const sp = new URLSearchParams(search)
    const caracBruto = texto(sp, 'carac')
    return {
      pagina: 'vitrine',
      filtros: {
        busca: texto(sp, 'busca'),
        tipo: texto(sp, 'tipo'),
        finalidade: ['venda', 'aluguel'].includes(sp.get('f')) ? sp.get('f') : '',
        cidade: texto(sp, 'cidade'),
        bairro: texto(sp, 'bairro'),
        condominio: texto(sp, 'condominio'),
        valorMin: texto(sp, 'min'),
        valorMax: texto(sp, 'max'),
        quartosMin: texto(sp, 'quartos'),
        vagasMin: texto(sp, 'vagas'),
        caracteristicas: caracBruto ? caracBruto.split(',').filter(Boolean) : [],
        soFavoritos: sp.get('favoritos') === '1',
      },
    }
  }

  // raiz do domínio: é a Início; qualquer outro caminho também cai aqui (em vez de "página não encontrada")
  return { pagina: 'inicio' }
}

export const linkPainel = PREFIXO_PAINEL
export const linkInicio = '/'
export const linkVitrine = PREFIXO_VITRINE
export const linkContato = '/contato'
export const linkRegularizacao = '/regularizacao-de-imoveis'
export const linkAnuncie = '/anuncie-seu-imovel'
export const linkPrivacidade = '/politica-de-privacidade'
export const linkImoveisAraruama = '/imoveis-em-araruama'
export const linkImoveisSaoPedro = '/imoveis-em-sao-pedro-da-aldeia'
export const linkImovel = (codigo) => `${PREFIXO_VITRINE}/${encodeURIComponent(codigo)}`

// "/contato?imovel=CA0001&titulo=..." — usado pelo link "Prefiro mensagem" da página do imóvel,
// pra chegar no formulário de contato já com o código e o título preenchidos.
export function linkContatoImovel(codigo, titulo) {
  const sp = new URLSearchParams()
  if (codigo) sp.set('imovel', codigo)
  if (titulo) sp.set('titulo', titulo)
  const qs = sp.toString()
  return qs ? `${linkContato}?${qs}` : linkContato
}

// Monta "/imoveis?tipo=casa&cidade=..." a partir de um objeto de filtros (ignora campos vazios)
export function linkBuscaImoveis(filtros = {}) {
  const sp = new URLSearchParams()
  const mapa = {
    busca: 'busca',
    tipo: 'tipo',
    finalidade: 'f',
    cidade: 'cidade',
    bairro: 'bairro',
    condominio: 'condominio',
    valorMin: 'min',
    valorMax: 'max',
    quartosMin: 'quartos',
    vagasMin: 'vagas',
  }
  for (const [chave, param] of Object.entries(mapa)) {
    const v = filtros[chave]
    if (v) sp.set(param, v)
  }
  if (Array.isArray(filtros.caracteristicas) && filtros.caracteristicas.length > 0) {
    sp.set('carac', filtros.caracteristicas.join(','))
  }
  if (filtros.soFavoritos) sp.set('favoritos', '1')
  const qs = sp.toString()
  return qs ? `${PREFIXO_VITRINE}?${qs}` : PREFIXO_VITRINE
}
