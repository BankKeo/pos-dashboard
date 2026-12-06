import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ResourceOption } from '@/components/shared/resource-page';

export interface LineItemValue {
  productId: string;
  [key: string]: string;
}

export interface LineItemColumn {
  key: string;
  label: string;
  kind: 'quantity' | 'money' | 'text';
  placeholder?: string;
}

interface LineItemsEditorProps<T extends LineItemValue> {
  items: T[];
  onChange: (items: T[]) => void;
  productOptions: ResourceOption[];
  columns: LineItemColumn[];
  createItem: () => T;
  addLabel?: string;
  emptyLabel?: string;
}

export function LineItemsEditor<T extends LineItemValue>({
  items,
  onChange,
  productOptions,
  columns,
  createItem,
  addLabel = 'Add item',
  emptyLabel = 'No items yet. Add at least one item.',
}: LineItemsEditorProps<T>) {
  const updateItem = (index: number, key: string, value: string) => {
    const next = items.map((item, itemIndex) =>
      itemIndex === index ? { ...item, [key]: value } : item,
    );
    onChange(next);
  };

  return (
    <div className="space-y-3">
      {items.length === 0 ? (
        <p className="text-muted-foreground rounded-lg border border-dashed p-4 text-center text-sm">
          {emptyLabel}
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((item, index) => (
            <div
              key={index}
              className="bg-muted/20 grid items-end gap-2 rounded-lg border p-3 sm:grid-cols-[minmax(0,2fr)_repeat(auto-fit,minmax(110px,1fr))_auto]"
            >
              <div className="space-y-1">
                <p className="text-muted-foreground text-xs">Product</p>
                <Select
                  value={item.productId || undefined}
                  onValueChange={(value) => updateItem(index, 'productId', value)}
                >
                  <SelectTrigger className="w-full" aria-label={`Product ${index + 1}`}>
                    <SelectValue placeholder="Select product" />
                  </SelectTrigger>
                  <SelectContent>
                    {productOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {columns.map((column) => (
                <div key={column.key} className="space-y-1">
                  <p className="text-muted-foreground text-xs">{column.label}</p>
                  <Input
                    type={column.kind === 'text' ? 'text' : 'number'}
                    step={column.kind === 'quantity' ? '0.0001' : '0.01'}
                    min={column.kind === 'text' ? undefined : '0'}
                    value={item[column.key] ?? ''}
                    onChange={(event) => updateItem(index, column.key, event.target.value)}
                    placeholder={column.placeholder}
                    aria-label={`${column.label} ${index + 1}`}
                  />
                </div>
              ))}

              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Remove item ${index + 1}`}
                onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
              >
                <Trash2 />
              </Button>
            </div>
          ))}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onChange([...items, createItem()])}
      >
        <Plus />
        {addLabel}
      </Button>
    </div>
  );
}
