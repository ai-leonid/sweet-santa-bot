'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTelegram } from '@/components/providers/telegram-provider';
import { updateOfflineParticipant } from '@/app/actions/game';
import type { LobbyParticipant } from '@/lib/game-access';
import { toast } from 'sonner';
import { Loader2, Pencil } from 'lucide-react';

type EditOfflineParticipantDialogProps = {
  gameId: string;
  participant: LobbyParticipant;
  onSuccess?: () => void;
};

export function EditOfflineParticipantDialog({
  gameId,
  participant,
  onSuccess,
}: EditOfflineParticipantDialogProps) {
  const { webApp } = useTelegram();
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState(participant.name);
  const [isLoading, setIsLoading] = useState(false);

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (open) setName(participant.name);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!webApp?.initData || !name.trim()) return;

    setIsLoading(true);
    const result = await updateOfflineParticipant(
      webApp.initData,
      gameId,
      participant.id,
      name.trim(),
    );

    if (result.success) {
      toast.success('Имя обновлено');
      setIsOpen(false);
      onSuccess?.();
    } else {
      toast.error(result.error || 'Не удалось изменить имя');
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
          aria-label={`Изменить имя ${participant.name}`}
        >
          <Pencil className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Имя оффлайн-участника</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor={`offline-name-${participant.id}`}>Имя</Label>
            <Input
              id={`offline-name-${participant.id}`}
              value={name}
              maxLength={40}
              onChange={(event) => setName(event.target.value)}
              disabled={isLoading}
            />
          </div>
          <Button type="submit" className="min-h-11 w-full" disabled={isLoading || !name.trim()}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            Сохранить
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
