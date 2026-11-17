import { useEffect, useState } from 'react';

import { Icon } from '@components';
import { apiFetch } from '@services';
import { useAuthStore } from '@store';
import { cn } from '@utils';

type SportAuthImageProps = {
  imageUrl: string;
  alt: string;
  className?: string;
};

/** Image JWT (blob URL) pour les photos de suivi. */
export function SportAuthImage({ imageUrl, alt, className }: SportAuthImageProps) {
  const token = useAuthStore((state) => state.token);
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !imageUrl) {
      setSrc(null);
      return;
    }
    let revoked: string | null = null;
    let cancelled = false;
    void (async () => {
      try {
        const response = await apiFetch(imageUrl, { method: 'GET' }, token);
        if (!response.ok) return;
        const blob = await response.blob();
        if (cancelled) return;
        const url = URL.createObjectURL(blob);
        revoked = url;
        setSrc(url);
      } catch {
        if (!cancelled) setSrc(null);
      }
    })();
    return () => {
      cancelled = true;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [imageUrl, token]);

  if (!src) {
    return (
      <div className={cn('flex items-center justify-center bg-subtle text-fg-muted', className)}>
        <Icon name="image" className="text-icon-md opacity-50" />
      </div>
    );
  }

  return <img src={src} alt={alt} className={cn('object-cover', className)} />;
}
