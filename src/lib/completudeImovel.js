// Checklist de completude do cadastro do imóvel: ajuda a achar o que falta preencher nos anúncios
// (pedido depois de uma auditoria do site — carteira pequena, então cada anúncio incompleto gera
// pergunta repetida no WhatsApp e passa menos confiança). Só avisa, nunca bloqueia nada — o
// corretor publica incompleto se quiser.
// Função pura (sem React nem Supabase), fácil de testar.

const TIPOS_RESIDENCIAIS = ['apartamento', 'casa']
const vazio = (v) => v === null || v === undefined || v === '' || (typeof v === 'number' && Number.isNaN(v))

// Lista de { id, rotulo, ok } — "ok" é se aquele item está preenchido pra este imóvel específico
// (alguns itens nem sempre se aplicam, ex.: quartos num terreno, então nem entram na lista).
export function itensChecklist(imovel) {
  if (!imovel) return []
  const itens = []

  itens.push({ id: 'titulo', rotulo: 'Título descritivo (tipo + bairro/cidade)', ok: String(imovel.titulo ?? '').trim().length >= 12 })

  const temPreco = !vazio(imovel.valor_venda) || !vazio(imovel.valor_aluguel)
  itens.push({ id: 'preco', rotulo: 'Preço de venda ou aluguel', ok: temPreco })

  itens.push({ id: 'bairro', rotulo: 'Bairro', ok: !vazio(imovel.bairro) })
  itens.push({ id: 'cidade', rotulo: 'Cidade', ok: !vazio(imovel.cidade) })

  if (TIPOS_RESIDENCIAIS.includes(imovel.tipo)) {
    const temComodos = Number(imovel.dormitorios ?? 0) > 0 || Number(imovel.banheiros ?? 0) > 0
    const temVaga = Number(imovel.vagas_cobertas ?? 0) + Number(imovel.vagas_descobertas ?? 0) > 0
    itens.push({ id: 'comodos', rotulo: 'Quartos e banheiros', ok: temComodos })
    itens.push({ id: 'vagas', rotulo: 'Vagas de garagem', ok: temVaga })
  }

  if (imovel.tipo !== 'terreno') {
    itens.push({ id: 'area', rotulo: 'Área construída', ok: Number(imovel.area_construida ?? 0) > 0 })
  }
  if (['terreno', 'rural', 'casa'].includes(imovel.tipo)) {
    itens.push({ id: 'area_terreno', rotulo: 'Área do terreno', ok: Number(imovel.area_terreno ?? 0) > 0 })
  }

  itens.push({
    id: 'condominio',
    rotulo: 'Condomínio (valor, ou marcar "sem condomínio")',
    ok: imovel.sem_condominio || Number(imovel.valor_condominio ?? 0) > 0,
  })
  itens.push({
    id: 'iptu',
    rotulo: 'IPTU (valor e periodicidade, ou marcar "sem IPTU")',
    ok: imovel.sem_iptu || (Number(imovel.valor_iptu ?? 0) > 0 && !vazio(imovel.iptu_periodo)),
  })

  itens.push({ id: 'financiamento', rotulo: 'Aceita financiamento (sim/não)', ok: typeof imovel.aceita_financiamento === 'boolean' })

  itens.push({ id: 'descricao', rotulo: 'Descrição vendedora (um parágrafo)', ok: String(imovel.comentarios ?? '').trim().length >= 40 })

  itens.push({ id: 'fotos', rotulo: 'Foto de capa', ok: Array.isArray(imovel.fotos) && imovel.fotos.length > 0 })

  return itens
}

// { completos, total, percentual, faltando: [...rótulos] }
export function completudeImovel(imovel) {
  const itens = itensChecklist(imovel)
  const completos = itens.filter((i) => i.ok).length
  const total = itens.length
  return {
    completos,
    total,
    percentual: total > 0 ? Math.round((completos / total) * 100) : 100,
    faltando: itens.filter((i) => !i.ok).map((i) => i.rotulo),
  }
}
