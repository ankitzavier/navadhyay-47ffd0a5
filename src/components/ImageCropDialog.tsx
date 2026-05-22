import { useCallback, useState } from 'react';
import Cropper, { Area } from 'react-easy-crop';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';

interface Props {
  open: boolean;
  file: File | null;
  aspect?: number;
  onClose: () => void;
  onCropped: (blob: Blob) => void;
  title?: string;
}

async function getCroppedBlob(imageSrc: string, area: Area, outW: number): Promise<Blob> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.crossOrigin = 'anonymous';
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = imageSrc;
  });
  const scale = outW / area.width;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(area.width * scale);
  canvas.height = Math.round(area.height * scale);
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/jpeg', 0.88));
}

export const ImageCropDialog = ({ open, file, aspect = 1, onClose, onCropped, title = 'Crop image' }: Props) => {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [areaPixels, setAreaPixels] = useState<Area | null>(null);
  const [busy, setBusy] = useState(false);

  const src = file ? URL.createObjectURL(file) : '';

  const onComplete = useCallback((_: Area, pixels: Area) => setAreaPixels(pixels), []);

  const handleSave = async () => {
    if (!areaPixels || !src) return;
    setBusy(true);
    try {
      const outW = aspect >= 1 ? 1200 : 900;
      const blob = await getCroppedBlob(src, areaPixels, outW);
      onCropped(blob);
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md p-0 gap-0 overflow-hidden">
        <DialogHeader className="p-4 pb-2"><DialogTitle>{title}</DialogTitle></DialogHeader>
        <div className="relative w-full h-[320px] bg-black">
          {src && (
            <Cropper
              image={src}
              crop={crop}
              zoom={zoom}
              aspect={aspect}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={onComplete}
            />
          )}
        </div>
        <div className="p-4 space-y-3">
          <div>
            <p className="text-xs text-muted-foreground mb-2">Zoom</p>
            <Slider value={[zoom]} min={1} max={3} step={0.05} onValueChange={(v) => setZoom(v[0])} />
          </div>
        </div>
        <DialogFooter className="p-4 pt-0 gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
          <Button onClick={handleSave} disabled={busy} className="flex-1">{busy ? 'Saving…' : 'Crop & Use'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ImageCropDialog;
