import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase.js'
import { useMeuPapel, PAPEIS } from '../lib/papel.js'
import Topo from './Topo.jsx'
import { EsqueletoLista } from './Esqueleto.jsx'
import { useConfirmar } from '../lib/confirmacao.jsx'

// Gestão da equipe: quem é diretor, supervisor, corretor ou administrativo. Diretor e supervisor
// veem o endereço exato e o contato do proprietário de qualquer imóvel; corretor e administrativo
// só veem isso dos imóveis deles (ou de um que tenham visita marcada). Só o diretor edita aqui.
export default function Corretores({ usuario, pagina, onPagina }) {
  const { ehDiretor } = useMeuPapel(usuario)
  const confirmar = useConfirmar()
  const [lista, setLista] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [salvandoId, setSalvandoId] = useState(null)

  const carregar = useCallback(async () => {
    const { data, error } = await supabase.from('corretores').select('*').order('nome')
    setCarregando(false)
    setErro(error ? error.message : '')
    setLista(data ?? [])
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function mudarPapel(c, papel) {
    if (c.papel === 'diretor' && papel !== 'diretor') {
      const ok = await confirmar({
        titulo: 'Tirar o papel de diretor',
        mensagem: `Tirar "${c.nome}" do papel de diretor? Quem é diretor ou supervisor vê o endereço exato e o contato do proprietário de qualquer imóvel; os demais só veem isso dos imóveis deles.`,
        textoConfirmar: 'Mudar papel',
      })
      if (!ok) return
    }
    setSalvandoId(c.id)
    const { error } = await supabase.from('corretores').update({ papel }).eq('id', c.id)
    setSalvandoId(null)
    if (error) return setErro(error.message)
    setLista((l) => l.map((x) => (x.id === c.id ? { ...x, papel } : x)))
    if (c.owner_id === usuario.id) window.dispatchEvent(new Event('corretor-atualizado'))
  }

  async function mudarAtivo(c, ativo) {
    setSalvandoId(c.id)
    const { error } = await supabase.from('corretores').update({ ativo }).eq('id', c.id)
    setSalvandoId(null)
    if (error) return setErro(error.message)
    setLista((l) => l.map((x) => (x.id === c.id ? { ...x, ativo } : x)))
  }

  return (
    <div className="app">
      <Topo usuario={usuario} pagina={pagina} onPagina={onPagina} />

      {!ehDiretor && !carregando && (
        <p className="erro faixa">Só o diretor pode alterar os papéis da equipe. Você pode ver a lista, mas não editar.</p>
      )}
      {erro && <p className="erro faixa">{erro}</p>}

      {carregando ? (
        <EsqueletoLista />
      ) : lista.length === 0 ? (
        <div className="vazio-grande">
          <p>Nenhum corretor cadastrado ainda.</p>
        </div>
      ) : (
        <main className="lista-corretores">
          <ul>
            {lista.map((c) => (
              <li key={c.id} className="linha-corretor">
                <div className="info-corretor">
                  <strong>{c.nome}</strong>
                  <span className="suave">{c.email}</span>
                </div>
                <select
                  value={c.papel}
                  disabled={!ehDiretor || salvandoId === c.id}
                  onChange={(e) => mudarPapel(c, e.target.value)}
                  aria-label={`Papel de ${c.nome}`}
                >
                  {PAPEIS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.rotulo}
                    </option>
                  ))}
                </select>
                <label className="marcar-ativo">
                  <input
                    type="checkbox"
                    checked={c.ativo}
                    disabled={!ehDiretor || salvandoId === c.id}
                    onChange={(e) => mudarAtivo(c, e.target.checked)}
                  />
                  Ativo
                </label>
              </li>
            ))}
          </ul>
        </main>
      )}
    </div>
  )
}
