import { useEffect, useRef, useState } from 'react'
import { enviarFotoEditada } from '../lib/imagens.js'

// Editor de foto bem simples: um pincel que borra (desfoca) a área por cima, pra apagar placa de
// carro ou qualquer outro detalhe que não devia aparecer na foto, direto do navegador (sem IA e
// sem serviço externo). Desenha em cima da própria resolução da foto (já reduzida no envio) e, ao
// salvar, sobe como um arquivo novo e substitui a URL na lista de fotos do imóvel.
const TAMANHO_MIN = 18
const TAMANHO_MAX = 70

export default function EditorFoto({ url, donoId, onCancelar, onSalvo }) {
  const canvasRef = useRef(null)
  const ctxRef = useRef(null)
  const historicoRef = useRef([]) // pilha de ImageData, pra "desfazer"
  const pintandoRef = useRef(false)
  const ultimoPontoRef = useRef(null)
  const [tamanhoPincel, setTamanhoPincel] = useState(36)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [temEdicao, setTemEdicao] = useState(false)

  useEffect(() => {
    let cancelado = false
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      if (cancelado) return
      const canvas = canvasRef.current
      canvas.width = img.naturalWidth
      canvas.height = img.naturalHeight
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0)
      ctxRef.current = ctx
      setCarregando(false)
    }
    img.onerror = () => !cancelado && setErro('Não foi possível carregar a foto pra editar.')
    img.src = url
    return () => {
      cancelado = true
    }
  }, [url])

  function salvarNoHistorico() {
    const canvas = canvasRef.current
    const ctx = ctxRef.current
    historicoRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height))
    if (historicoRef.current.length > 15) historicoRef.current.shift()
  }

  // Posição do ponteiro convertida da tela (CSS, redimensionada) pra pixels reais do canvas
  function posicaoNoCanvas(e) {
    const canvas = canvasRef.current
    const r = canvas.getBoundingClientRect()
    const escalaX = canvas.width / r.width
    const escalaY = canvas.height / r.height
    return { x: (e.clientX - r.left) * escalaX, y: (e.clientY - r.top) * escalaY }
  }

  // Borra um círculo ao redor do ponto: desenha o próprio canvas (desfocado) de novo por cima,
  // recortado num círculo — repetir o traço no mesmo lugar borra ainda mais (fica bem ilegível).
  function borrarPonto(x, y) {
    const canvas = canvasRef.current
    const ctx = ctxRef.current
    const raio = Math.max(8, tamanhoPincel / 2)
    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, raio, 0, Math.PI * 2)
    ctx.clip()
    ctx.filter = `blur(${Math.max(4, raio / 2.2)}px)`
    ctx.drawImage(canvas, 0, 0)
    ctx.restore()
  }

  function borrarTraco(de, para) {
    // preenche o traço com vários pontos, pra não deixar "buracos" quando o mouse se move rápido
    const dist = Math.hypot(para.x - de.x, para.y - de.y)
    const passos = Math.max(1, Math.ceil(dist / (tamanhoPincel / 3)))
    for (let i = 1; i <= passos; i++) {
      borrarPonto(de.x + ((para.x - de.x) * i) / passos, de.y + ((para.y - de.y) * i) / passos)
    }
  }

  function iniciarTraco(e) {
    if (carregando) return
    salvarNoHistorico()
    pintandoRef.current = true
    const p = posicaoNoCanvas(e)
    ultimoPontoRef.current = p
    borrarPonto(p.x, p.y)
    setTemEdicao(true)
  }

  function continuarTraco(e) {
    if (!pintandoRef.current) return
    const p = posicaoNoCanvas(e)
    borrarTraco(ultimoPontoRef.current, p)
    ultimoPontoRef.current = p
  }

  function pararTraco() {
    pintandoRef.current = false
    ultimoPontoRef.current = null
  }

  function desfazer() {
    const anterior = historicoRef.current.pop()
    if (!anterior) return
    ctxRef.current.putImageData(anterior, 0, 0)
    setTemEdicao(historicoRef.current.length > 0)
  }

  async function salvar() {
    setSalvando(true)
    setErro('')
    try {
      const canvas = canvasRef.current
      const blob = await new Promise((ok) => canvas.toBlob((b) => ok(b), 'image/webp', 0.88))
      if (!blob) throw new Error('não foi possível gerar a imagem editada')
      const novaUrl = await enviarFotoEditada(blob, donoId)
      onSalvo(novaUrl)
    } catch (err) {
      setErro(err.message || 'Erro ao salvar a foto editada.')
      setSalvando(false)
    }
  }

  return (
    <div className="editor-foto-fundo" role="dialog" aria-modal="true">
      <div className="editor-foto">
        <div className="editor-foto-topo">
          <span>Borrar placas e outros detalhes — arraste sobre a área</span>
          <button type="button" className="fechar" onClick={onCancelar} aria-label="Fechar sem salvar">
            ✕
          </button>
        </div>

        <div className="editor-foto-tela">
          {carregando && <p className="suave">Carregando foto…</p>}
          <canvas
            ref={canvasRef}
            className="editor-foto-canvas"
            style={{ display: carregando ? 'none' : 'block' }}
            onPointerDown={iniciarTraco}
            onPointerMove={continuarTraco}
            onPointerUp={pararTraco}
            onPointerLeave={pararTraco}
          />
        </div>

        {erro && <p className="erro">{erro}</p>}

        <div className="editor-foto-controles">
          <label className="editor-foto-pincel">
            Tamanho do pincel
            <input
              type="range"
              min={TAMANHO_MIN}
              max={TAMANHO_MAX}
              value={tamanhoPincel}
              onChange={(e) => setTamanhoPincel(Number(e.target.value))}
            />
          </label>
          <div className="editor-foto-acoes">
            <button type="button" className="secundario" onClick={desfazer} disabled={!temEdicao || salvando}>
              Desfazer
            </button>
            <button type="button" className="secundario" onClick={onCancelar} disabled={salvando}>
              Cancelar
            </button>
            <button type="button" onClick={salvar} disabled={!temEdicao || salvando || carregando}>
              {salvando ? 'Salvando…' : 'Salvar foto'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
