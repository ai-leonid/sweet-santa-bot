'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function GamesBackButton() {
  const router = useRouter();

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-lg"
      className="min-h-11 min-w-11"
      aria-label="Назад к играм"
      onClick={() => router.push('/')}
    >
      <ArrowLeft className="h-4 w-4" />
    </Button>
  );
}
