// Ajusta <title> e a meta description pra uma página pública específica, e devolve ao que
// estava antes ao sair da página (as outras páginas do site não usam isso — cada uma só define
// o <title>; sem o "devolver", a description desta página ficaria "grudada" ao navegar pra outra).
import { useEffect } from 'react'

export function useSeoPagina(titulo, descricao) {
  useEffect(() => {
    const tituloAnterior = document.title
    const metaDescricao = document.querySelector('meta[name="description"]')
    const descricaoAnterior = metaDescricao?.getAttribute('content') ?? null

    document.title = titulo
    if (descricao && metaDescricao) metaDescricao.setAttribute('content', descricao)

    return () => {
      document.title = tituloAnterior
      if (descricaoAnterior !== null && metaDescricao) metaDescricao.setAttribute('content', descricaoAnterior)
    }
  }, [titulo, descricao])
}
