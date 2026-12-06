import { Store } from 'lucide-react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useSelectedStore } from '../selected-store-context';

export function StoreSelector() {
  const { stores, selectedStoreId, setSelectedStoreId } = useSelectedStore();

  if (stores.length === 0) {
    return null;
  }

  return (
    <Select value={selectedStoreId} onValueChange={setSelectedStoreId}>
      <SelectTrigger
        size="sm"
        className="hidden w-[190px] gap-2 md:flex"
        aria-label="Current store"
      >
        <Store className="text-muted-foreground size-3.5 shrink-0" />
        <SelectValue placeholder="Select store" />
      </SelectTrigger>
      <SelectContent>
        {stores.map((store) => (
          <SelectItem key={store.id} value={store.id}>
            {store.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
