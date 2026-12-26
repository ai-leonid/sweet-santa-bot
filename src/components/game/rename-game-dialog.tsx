'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTelegram } from '@/components/providers/telegram-provider';
import { updateGameTitle } from '@/app/actions/game';
import { TITLE_PLACEHOLDER } from '@/lib/holiday/copy';
import { toast } from 'sonner';
import { Loader2, Pencil } from 'lucide-react';

type RenameGameDialogProps = {
  gameId: string;
  title: string;
  onSuccess?: () => void;
};

export function RenameGameDialog({ gameId, title, onSuccess }: RenameGameDialogProps) {
  const { webApp } = useTelegram();
  const [isOpen, setIsOpen] = useState(false);
  const [nextTitle, setNextTitle] = useState(title);
  const [isLoading, setIsLoading] = useState(false);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open) setNextTitle(title);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!webApp?.initData || !nextTitle.trim()) return;

    setIsLoading(true);
    const result = await updateGameTitle(webApp.initData, gameId, nextTitle.trim());
    if (result.success) {
      toast.success('Название обновлено');
      setIsOpen(false);
      onSuccess?.();
    } else {
      toast.error(result.error || 'Не удалось изменить название');
    }
    setIsLoading(false);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon-lg"
          className="min-h-11 min-w-11"
          aria-label="Изменить название игры"
        >
          <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Название игры</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="game-title">Название</Label>
            <Input
              id="game-title"
              placeholder={TITLE_PLACEHOLDER}
              value={nextTitle}
              maxLength={80}
              onChange={(event) => setNextTitle(event.target.value)}
              disabled={isLoading}
            />
          </div>
          <Button type="submit" className="min-h-11 w-full" disabled={isLoading || !nextTitle.trim()}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Сохранить
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
