
'use client';

import { useState, useEffect } from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

type CategorySelectorProps = {
  availableCategories: string[];
  defaultSelectedCategories: string[];
  onSelectionChange?: (selected: Set<string>) => void;
};

export function CategorySelector({
  availableCategories,
  defaultSelectedCategories,
  onSelectionChange,
}: CategorySelectorProps) {
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(
    new Set(defaultSelectedCategories)
  );

  const handleCheckboxChange = (category: string, checked: boolean) => {
    const newSelected = new Set(selectedCategories);
    if (checked) {
      newSelected.add(category);
    } else {
      newSelected.delete(category);
    }
    setSelectedCategories(newSelected);
  };

  useEffect(() => {
    if (onSelectionChange) {
      onSelectionChange(selectedCategories);
    }
  }, [selectedCategories, onSelectionChange]);

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {availableCategories.map((category) => (
        <Label
          key={category}
          htmlFor={category}
          className="flex items-center gap-3 p-4 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors has-[:checked]:bg-primary/10 has-[:checked]:border-primary"
        >
          <Checkbox
            id={category}
            checked={selectedCategories.has(category)}
            onCheckedChange={(checked) =>
              handleCheckboxChange(category, !!checked)
            }
          />
          <span className="font-normal">{category}</span>
        </Label>
      ))}
    </div>
  );
}
