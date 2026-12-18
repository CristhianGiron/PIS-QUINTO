import { useEffect, useId, useRef, useState } from 'react';
import { ImagePlus, MousePointer2, Move, RotateCcw } from 'lucide-react';
import { SecondaryButton } from './ActionBar';
import './AvatarImagePicker.css';

export function AvatarImagePicker({ file, onChange }) {
  const id = useId();
  const [source, setSource] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [dimensions, setDimensions] = useState(null);
  const [position, setPosition] = useState({ x: 50, y: 50, zoom: 1 });
  const [error, setError] = useState('');
  const [showDragHint, setShowDragHint] = useState(true);
  const dragStart = useRef(null);
  useEffect(() => {
    if (!selectedFile) { setSource(null); return undefined; }
    const url = URL.createObjectURL(selectedFile); setSource(url); return () => URL.revokeObjectURL(url);
  }, [selectedFile]);
  async function choose(event) {
    const next = event.target.files?.[0];
    if (!next) return;
    if (!['image/jpeg','image/png','image/webp'].includes(next.type) || next.size > 5 * 1024 * 1024) {
      setError('Elige una imagen JPG, PNG o WebP de hasta 5 MB.'); event.target.value = ''; onChange(null); return;
    }
    setError(''); setPosition({x:50,y:50,zoom:1}); setDimensions(null); setShowDragHint(true); setSelectedFile(next); onChange(null);
  }
  function startDrag(event) {
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    setShowDragHint(false);
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = { pointerId:event.pointerId, x:event.clientX, y:event.clientY, position, dimensions, size:{width:event.currentTarget.clientWidth,height:event.currentTarget.clientHeight} };
  }
  function moveCrop(event) {
    const start = dragStart.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const {width,height} = start.size;
    if (!dimensions || !width || !height) return;
    const scale = Math.max(width/dimensions.width,height/dimensions.height);
    const dx = event.clientX-start.x, dy = event.clientY-start.y;
    const zoom = start.position.zoom;
    const overflowX = Math.max(0,dimensions.width*scale*zoom-width);
    const overflowY = Math.max(0,dimensions.height*scale*zoom-height);
    const clamp = value => Math.max(0, Math.min(100, value));
    setPosition(current => ({
      ...current,
      zoom,
      x:overflowX ? clamp(start.position.x - (dx/overflowX)*100) : start.position.x,
      y:overflowY ? clamp(start.position.y - (dy/overflowY)*100) : start.position.y,
    }));
  }
  function stopDrag(event) {
    if (dragStart.current?.pointerId !== event.pointerId) return;
    dragStart.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  }
  function nudgeCrop(event) {
    const step = event.shiftKey ? 5 : 2;
    const directions = { ArrowLeft:[-step,0], ArrowRight:[step,0], ArrowUp:[0,-step], ArrowDown:[0,step] };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    setShowDragHint(false);
    setPosition(current => ({ ...current, x:Math.max(0,Math.min(100,current.x+direction[0])), y:Math.max(0,Math.min(100,current.y+direction[1])) }));
  }
  async function applyCrop() {
    if (!selectedFile) return;
    try {
      const image = new Image(); image.src = source; await image.decode();
      const side = Math.min(image.naturalWidth, image.naturalHeight) / position.zoom;
      const sx = (image.naturalWidth-side) * position.x/100, sy=(image.naturalHeight-side)*position.y/100;
      const canvas = document.createElement('canvas'); canvas.width=512; canvas.height=512;
      canvas.getContext('2d').drawImage(image,sx,sy,side,side,0,0,512,512);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, selectedFile.type === 'image/png' ? 'image/png' : 'image/jpeg', .92));
      if (!blob) throw new Error('No se pudo preparar el recorte.');
      const cropped = new File([blob], selectedFile.name.replace(/\.[^.]+$/, '')+'-perfil.'+(blob.type==='image/png'?'png':'jpg'), {type:blob.type});
      onChange(cropped); setSelectedFile(cropped);
    } catch(e) { setError(e.message || 'No se pudo recortar la imagen.'); }
  }
  return <div className="space-y-3 rounded-xl border border-line bg-panel-soft p-4">
    <label htmlFor={id} className="block text-sm font-medium text-heading">Foto de perfil</label>
    <p className="text-sm text-muted">Ajusta el encuadre que se usará dentro del círculo del perfil.</p>
    <label htmlFor={id} className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-line bg-panel px-4 py-2 text-sm font-semibold text-heading hover:border-primary"><ImagePlus size={18}/>Elegir imagen
      <input id={id} className="sr-only" type="file" accept="image/jpeg,image/png,image/webp" onChange={choose}/>
    </label>
    {source && <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      <div className="flex flex-none flex-col items-center gap-2">
        <div
          className="relative h-36 w-36 touch-none select-none overflow-hidden rounded-full border-4 border-panel shadow-card ring-2 ring-primary/30 cursor-grab active:cursor-grabbing"
          onPointerDown={startDrag}
          onPointerMove={moveCrop}
          onPointerUp={stopDrag}
          onPointerCancel={stopDrag}
          onKeyDown={nudgeCrop}
          role="group"
          tabIndex={0}
          aria-label="Encuadre de la foto. Arrastra para moverla; también puedes usar las flechas del teclado."
        >
          <img src={source} alt="Vista previa circular de la foto" onLoad={event=>setDimensions({width:event.currentTarget.naturalWidth,height:event.currentTarget.naturalHeight})} draggable="false" className="pointer-events-none absolute max-w-none" style={dimensions?(()=>{const size=136,scale=Math.max(size/dimensions.width,size/dimensions.height),width=dimensions.width*scale*position.zoom,height=dimensions.height*scale*position.zoom;return {width:`${width}px`,height:`${height}px`,left:`-${Math.max(0,width-size)*position.x/100}px`,top:`-${Math.max(0,height-size)*position.y/100}px`};})():{width:'100%',height:'100%'}} />
          {showDragHint && <span className="sgp-avatar-crop-hint" aria-hidden="true">
            <MousePointer2 className="sgp-avatar-crop-pointer sgp-avatar-crop-pointer-trail" size={21} />
            <MousePointer2 className="sgp-avatar-crop-pointer sgp-avatar-crop-pointer-ghost" size={21} />
            <MousePointer2 className="sgp-avatar-crop-pointer" size={21} />
          </span>}
        </div>
        <span className="inline-flex items-center gap-1 text-xs text-muted"><Move size={14} aria-hidden="true" />Arrastra para encuadrar</span>
      </div>
      <div className="min-w-0 flex-1 space-y-3">
        <label className="block text-sm text-body">Acercamiento <span className="text-muted">{position.zoom.toFixed(1)}×</span><input aria-label="Acercamiento del recorte" type="range" min="1" max="3" step="0.05" value={position.zoom} onChange={e=>setPosition(p=>({...p,zoom:Number(e.target.value)}))} className="mt-1 w-full"/></label>
        <p className="text-xs text-muted">El zoom solo cambia con este deslizador; luego puedes arrastrar la imagen para encuadrarla.</p>
        <div className="flex flex-wrap items-center gap-2"><SecondaryButton type="button" icon={RotateCcw} onClick={()=>setPosition({x:50,y:50,zoom:1})}>Restablecer</SecondaryButton><span className="text-xs text-muted">{selectedFile?.name} · recorte cuadrado</span></div>
        <button type="button" onClick={applyCrop} className="min-h-10 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">Aplicar recorte</button>
      </div>
    </div>}
    {file && <p role="status" className="text-sm text-success-strong">Recorte aplicado y listo para guardar: {file.name}</p>}
    {error && <p role="alert" className="text-sm text-danger-strong">{error}</p>}
  </div>;
}
