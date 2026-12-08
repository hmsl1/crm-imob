// Papel (perfil de acesso) do corretor logado: diretor, supervisor, corretor ou administrativo.
// Diretor e supervisor veem tudo no CRM (endereço exato e contato do proprietário de qualquer
// imóvel); corretor e administrativo só veem isso dos imóveis deles. Mesmo padrão de cache do
// src/lib/corretor.js: evita a tela "piscar" sem permissão por um instante até a consulta voltar.
import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase.js'

const EVENTO = 'corretor-atualizado'

export const PAPEIS = [
  { id: 'diretor', rotulo: 'Diretor' },
  { id: 'supervisor', rotulo: 'Supervisor' },
  { id: 'corretor', rotulo: 'Corretor' },
  { id: 'administrativo', rotulo: 'Administrativo' },
]

export function rotuloPapel(id) {
  return PAPEIS.find((p) => p.id === id)?.rotulo ?? 'Corretor'
}

const memoria = {}
const chavePapel = (id) => `crm:papel-corretor:${id}`
function papelConhecido(usuario) {
  if (memoria[usuario?.id]) return memoria[usuario.id]
  try {
    const salvo = localStorage.getItem(chavePapel(usuario?.id))
    if (salvo) return (memoria[usuario.id] = salvo)
  } catch {
    /* sem armazenamento: usa só a memória desta sessão */
  }
  return null
}
function lembrarPapel(usuario, papel) {
  memoria[usuario.id] = papel
  try {
    localStorage.setItem(chavePapel(usuario.id), papel)
  } catch {
    /* ignora */
  }
}

// { papel, ehDiretor, veTudo }: ehDiretor só é true pro diretor; veTudo também inclui supervisor.
export function useMeuPapel(usuario) {
  const [papel, setPapel] = useState(() => papelConhecido(usuario) ?? 'corretor')

  const carregar = useCallback(() => {
    if (!usuario?.id) return
    supabase
      .from('corretores')
      .select('papel')
      .eq('owner_id', usuario.id)
      .eq('e_proprio', true)
      .maybeSingle()
      .then(({ data }) => {
        const valor = data?.papel || 'corretor'
        lembrarPapel(usuario, valor)
        setPapel(valor)
      })
  }, [usuario?.id])

  useEffect(() => {
    carregar()
    window.addEventListener(EVENTO, carregar)
    return () => window.removeEventListener(EVENTO, carregar)
  }, [carregar])

  return { papel, ehDiretor: papel === 'diretor', veTudo: papel === 'diretor' || papel === 'supervisor' }
}
