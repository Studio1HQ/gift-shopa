export type Category = {
  id: string;
  name: string;
  emoji: string;
  color: string;
};

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  imageUrl: string;
  rating: number;
  reviewCount: number;
  featured: boolean;
  emoji: string;
};

export type CartItem = Product & { quantity: number };
