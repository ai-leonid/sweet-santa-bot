import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

const meta = {
  title: 'Компоненты/Базовые',
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Buttons: Story = {
  name: 'Кнопки',
  render: () => (
    <div className="mx-auto flex max-w-md flex-col gap-3 p-4">
      <Button>Основная</Button>
      <Button variant="outline">Контур</Button>
      <Button variant="secondary">Вторичная</Button>
      <Button disabled>Недоступна</Button>
    </div>
  ),
};

export const Badges: Story = {
  name: 'Бейджи',
  render: () => (
    <div className="mx-auto flex max-w-md gap-2 p-4">
      <Badge>Жеребьевка прошла</Badge>
      <Badge variant="secondary">Собираем компанию</Badge>
    </div>
  ),
};

export const Cards: Story = {
  name: 'Карточка',
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <Card>
        <CardHeader>
          <CardTitle>Офисный обмен</CardTitle>
        </CardHeader>
        <CardContent>Три участника, черновик.</CardContent>
      </Card>
    </div>
  ),
};

export const Fields: Story = {
  name: 'Поле ввода',
  render: () => (
    <div className="mx-auto max-w-md space-y-2 p-4">
      <Label htmlFor="story-title">Название</Label>
      <Input id="story-title" defaultValue="Операция Мандарин" />
    </div>
  ),
};

export const Avatars: Story = {
  name: 'Аватар',
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <Avatar>
        <AvatarFallback>LE</AvatarFallback>
      </Avatar>
    </div>
  ),
};

export const DialogStory: Story = {
  name: 'Диалог',
  render: () => (
    <div className="mx-auto max-w-md p-4">
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="outline">Открыть диалог</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Создать игру</DialogTitle>
          </DialogHeader>
          <Input defaultValue="Офисный обмен" />
        </DialogContent>
      </Dialog>
    </div>
  ),
};
