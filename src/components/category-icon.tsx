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

export function CategoryIcon({ category }: { category: string }) {
  const name = category.toLowerCase();
  const Icon = !name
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
  return <Icon size={24} aria-hidden="true" />;
}
