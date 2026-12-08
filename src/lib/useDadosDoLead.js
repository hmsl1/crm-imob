// Carrega do Supabase tudo o que fica "em volta" do lead: imóveis vinculados, visitas, lembretes, histórico.
import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const VAZIO = { vinculos: [], visitas: [], lembretes: [], interacoes: [], imoveis: [] }

export function useDadosDoLead(leadId) {
  const [dados, setDados] = useState(VAZIO)
  const [erro, setErro] = useState('')

  const recarregar = useCallback(async () => {
    if (!leadId) return
    const respostas = await Promise.all([
      // imoveis(*) aqui iria direto na tabela (sem a mascara da view), então busca só os ids vinculados
      // e pega os dados de cada imóvel depois, via imoveis_crm (endereço/contato mascarados se não for o dono).
      supabase.from('lead_imovel').select('imovel_id').eq('lead_id', leadId),
      supabase.from('visitas').select('*, imoveis(id, titulo, codigo)').eq('lead_id', leadId).order('quando'),
      supabase.from('lembretes').select('*').eq('lead_id', leadId).order('quando'),
      supabase.from('interacoes').select('*').eq('lead_id', leadId).order('created_at', { ascending: false }),
      supabase.from('imoveis_crm').select('*').order('titulo'),
    ])
    const falha = respostas.find((r) => r.error)
    setErro(falha ? falha.error.message : '')
    const [vinculosBrutos, visitas, lembretes, interacoes, imoveis] = respostas.map((r) => r.data ?? [])
    const porId = new Map(imoveis.map((i) => [i.id, i]))
    setDados({
      vinculos: vinculosBrutos.map((v) => porId.get(v.imovel_id)).filter(Boolean),
      visitas,
      lembretes,
      interacoes,
      imoveis,
    })
  }, [leadId])

  useEffect(() => {
    recarregar()
  }, [recarregar])

  return { ...dados, erro, recarregar }
}
