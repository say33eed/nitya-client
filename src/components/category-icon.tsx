import {
  LayoutGrid,
  ShoppingBasket,
  Carrot,
  Apple,
  Wheat,
  Milk,
  Egg,
  CookingPot,
  Fish,
  Beef,
  Bean,
  CupSoda,
} from 'lucide-react';

export const categoryIconOptions = [
  { value: 'basket', label: 'Basket', Icon: ShoppingBasket },
  { value: 'carrot', label: 'Vegetables', Icon: Carrot },
  { value: 'apple', label: 'Fruit', Icon: Apple },
  { value: 'wheat', label: 'Grains', Icon: Wheat },
  { value: 'milk', label: 'Dairy', Icon: Milk },
  { value: 'egg', label: 'Eggs', Icon: Egg },
  { value: 'pot', label: 'Pantry', Icon: CookingPot },
  { value: 'fish', label: 'Fish', Icon: Fish },
  { value: 'beef', label: 'Meat', Icon: Beef },
  { value: 'bean', label: 'Beans', Icon: Bean },
  { value: 'drink', label: 'Drinks', Icon: CupSoda },
  { value: 'grid', label: 'Grid', Icon: LayoutGrid },
];

export function CategoryIcon({ category, icon }: { category: string; icon?: string | null }) {
  const name = category.toLowerCase();
  const fallback = !name
    ? LayoutGrid
    : /vegetable|produce/.test(name)
      ? Carrot
      : /fruit/.test(name)
        ? Apple
        : /grain|rice|flour/.test(name)
          ? Wheat
          : /dairy|milk/.test(name)
            ? Milk
            : /egg/.test(name)
              ? Egg
              : /pulse|lentil|bean/.test(name)
                ? Bean
                : /fish|seafood/.test(name)
                  ? Fish
                  : /meat|poultry/.test(name)
                    ? Beef
                    : /drink|beverage/.test(name)
                      ? CupSoda
                      : /pantry|cooking|spice|oil/.test(name)
                        ? CookingPot
                        : ShoppingBasket;
  const Icon = categoryIconOptions.find((option) => option.value === icon)?.Icon ?? fallback;
  return <Icon size={24} aria-hidden="true" />;
}
