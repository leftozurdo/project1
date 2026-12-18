"use client";

import { Dialog, DialogContent } from "@/components/ui/primitives";

export function MediaLightbox({
  open,
  onOpenChange,
  url,
  kind,
  title,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  url: string | null;
  kind: "image" | "video";
  title?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={title || "Recuerdo"} className="max-w-4xl border-none bg-ink/95">
        {url ? (
          kind === "video" ? (
            // eslint-disable-next-line jsx-a11y/media-has-caption
            <video src={url} controls autoPlay className="max-h-[75dvh] w-full rounded-2xl bg-black" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt={title ?? ""} className="max-h-[76dvh] w-full rounded-2xl object-contain" />
          )
        ) : (
          <p className="py-10 text-center text-sm text-cream/70">No se pudo cargar el archivo.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
