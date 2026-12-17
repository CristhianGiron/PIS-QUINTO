import { useEffect, useId, useState } from 'react';
import { ImagePlus, RotateCcw } from 'lucide-react';
import { SecondaryButton } from './ActionBar';

export function AvatarImagePicker({ file, onChange }) {
  const id = useId();
  const [source, setSource] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [position, setPosition] = useState({ x: 50, y: 50, zoom: 1 });
  const [error, setError] = useState('');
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
    setError(''); setPosition({x:50,y:50,zoom:1}); setSelectedFile(next); onChange(null);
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
      <div className="h-36 w-36 flex-none overflow-hidden rounded-full border-4 border-panel shadow-card ring-2 ring-primary/30">
        <img src={source} alt="Vista previa circular de la foto" className="h-full w-full object-cover" style={{objectPosition:`${position.x}% ${position.y}%`,transform:`scale(${position.zoom})`}} />
      </div>
      <div className="min-w-0 flex-1 space-y-3">
        <label className="block text-sm text-body">Ajuste horizontal<input aria-label="Ajuste horizontal del recorte" type="range" min="0" max="100" value={position.x} onChange={e=>setPosition(p=>({...p,x:Number(e.target.value)}))} className="mt-1 w-full"/></label>
        <label className="block text-sm text-body">Ajuste vertical<input aria-label="Ajuste vertical del recorte" type="range" min="0" max="100" value={position.y} onChange={e=>setPosition(p=>({...p,y:Number(e.target.value)}))} className="mt-1 w-full"/></label>
        <label className="block text-sm text-body">Acercamiento<input aria-label="Acercamiento del recorte" type="range" min="1" max="3" step="0.05" value={position.zoom} onChange={e=>setPosition(p=>({...p,zoom:Number(e.target.value)}))} className="mt-1 w-full"/></label>
        <div className="flex flex-wrap items-center gap-2"><SecondaryButton type="button" icon={RotateCcw} onClick={()=>setPosition({x:50,y:50,zoom:1})}>Restablecer</SecondaryButton><span className="text-xs text-muted">{selectedFile?.name} · recorte cuadrado</span></div>
        <button type="button" onClick={applyCrop} className="min-h-10 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">Aplicar recorte</button>
      </div>
    </div>}
    {file && <p role="status" className="text-sm text-success-strong">Recorte aplicado y listo para guardar: {file.name}</p>}
    {error && <p role="alert" className="text-sm text-danger-strong">{error}</p>}
  </div>;
}
