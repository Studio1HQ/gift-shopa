import type { Category, Product } from "@/types/product";

const image = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=85`;

export const categories: Category[] = [
  { id: "birthday", name: "Birthday", emoji: "🎂", color: "#F9DFD6" },
  { id: "self-care", name: "Self care", emoji: "🕯️", color: "#E8E0F4" },
  { id: "home", name: "Home", emoji: "🏠", color: "#DCEDE5" },
  { id: "romance", name: "Romance", emoji: "💐", color: "#F8DFE8" },
  { id: "personalized", name: "Personalized", emoji: "✨", color: "#F7E9C7" },
];

export const products: Product[] = [
  {
    id: "personalized-gift-box",
    name: "Personalized Gift Box",
    description:
      "A beautifully packed keepsake box with a name tag, handwritten note, and thoughtful little treats.",
    price: 48,
    category: "Personalized",
    imageUrl: image("photo-1549465220-1a8b9238cd48"),
    rating: 4.9,
    reviewCount: 128,
    featured: true,
    emoji: "🎁",
  },
  {
    id: "luxury-scented-candle",
    name: "Luxury Scented Candle",
    description:
      "Slow-burning soy wax with warm amber, cedarwood, and a soft cashmere finish.",
    price: 32,
    category: "Self care",
    imageUrl: image("photo-1603006905003-be475563bc59"),
    rating: 4.8,
    reviewCount: 94,
    featured: true,
    emoji: "🕯️",
  },
  {
    id: "classic-wristwatch",
    name: "Classic Wristwatch",
    description:
      "A polished everyday timepiece with a refined leather strap and clean ivory dial.",
    price: 89,
    category: "For him",
    imageUrl: image("photo-1524805444758-089113d48a6d"),
    rating: 4.7,
    reviewCount: 76,
    featured: true,
    emoji: "⌚",
  },
  {
    id: "mini-flower-bouquet",
    name: "Mini Flower Bouquet",
    description:
      "A cheerful hand-tied bouquet of seasonal blooms, ready to brighten their day.",
    price: 28,
    category: "Romance",
    imageUrl: image("photo-1523438885200-e635ba2c371e"),
    rating: 4.9,
    reviewCount: 142,
    featured: true,
    emoji: "💐",
  },
  {
    id: "self-care-gift-set",
    name: "Self-Care Gift Set",
    description:
      "A restorative ritual with bath salts, body oil, a face mask, and a calming tea.",
    price: 44,
    category: "Self care",
    imageUrl: image("photo-1608571423902-eed4a5ad8108"),
    rating: 4.8,
    reviewCount: 117,
    featured: true,
    emoji: "🧴",
  },
  {
    id: "ceramic-coffee-mug",
    name: "Ceramic Coffee Mug",
    description:
      "A hand-finished stoneware mug made for slow mornings and favorite blends.",
    price: 24,
    category: "Home",
    imageUrl: image("photo-1514228742587-6b1558fcca3d"),
    rating: 4.6,
    reviewCount: 61,
    featured: false,
    emoji: "☕",
  },
  {
    id: "premium-chocolate-box",
    name: "Premium Chocolate Box",
    description:
      "Twelve small-batch chocolates in rich caramel, dark cocoa, and hazelnut flavors.",
    price: 26,
    category: "Birthday",
    imageUrl: image("photo-1575377427642-087cf684f29d"),
    rating: 4.9,
    reviewCount: 209,
    featured: true,
    emoji: "🍫",
  },
  {
    id: "leather-gift-wallet",
    name: "Leather Gift Wallet",
    description:
      "A slim full-grain leather wallet with a classic profile and room for the essentials.",
    price: 52,
    category: "For him",
    imageUrl: image("photo-1627123424574-724758594e93"),
    rating: 4.7,
    reviewCount: 83,
    featured: false,
    emoji: "👝",
  },
  {
    id: "decorative-table-lamp",
    name: "Decorative Table Lamp",
    description:
      "A softly sculpted lamp that brings a warm, inviting glow to a bedside or reading nook.",
    price: 68,
    category: "Home",
    imageUrl: image("photo-1507473885765-e6ed057f782c"),
    rating: 4.6,
    reviewCount: 54,
    featured: false,
    emoji: "💡",
  },
  {
    id: "customized-photo-frame",
    name: "Customized Photo Frame",
    description:
      "A modern wood frame with space for a favorite memory and a custom engraved caption.",
    price: 38,
    category: "Personalized",
    imageUrl: image("photo-1582561833407-b9537a7d3f81"),
    rating: 4.8,
    reviewCount: 101,
    featured: false,
    emoji: "🖼️",
  },
  {
    id: "luxury-perfume-set",
    name: "Luxury Perfume Set",
    description:
      "A discovery set of three elegant fragrances for day, night, and every special occasion.",
    price: 72,
    category: "Self care",
    imageUrl: image("photo-1541643600914-78b084683601"),
    rating: 4.9,
    reviewCount: 89,
    featured: true,
    emoji: "🌸",
  },
  {
    id: "plush-teddy-bear",
    name: "Plush Teddy Bear",
    description:
      "An irresistibly soft companion with a satin ribbon, made for hugs and happy milestones.",
    price: 29,
    category: "Birthday",
    imageUrl: image("photo-1559454403-b8fb88521f11"),
    rating: 4.7,
    reviewCount: 166,
    featured: false,
    emoji: "🧸",
  },
  {
    id: "jewelry-gift-box",
    name: "Jewelry Gift Box",
    description:
      "A velvet-lined keepsake box for a treasured piece, finished with a delicate ribbon.",
    price: 35,
    category: "Romance",
    imageUrl: image("photo-1515562141207-7a88fb7ce338"),
    rating: 4.8,
    reviewCount: 72,
    featured: false,
    emoji: "💍",
  },
  {
    id: "elegant-notebook-set",
    name: "Elegant Notebook Set",
    description:
      "A linen-bound notebook, brass pen, and page markers for ideas worth keeping.",
    price: 31,
    category: "Personalized",
    imageUrl: image("photo-1455390582262-044cdead277a"),
    rating: 4.7,
    reviewCount: 65,
    featured: false,
    emoji: "📓",
  },
  {
    id: "birthday-surprise-box",
    name: "Birthday Surprise Box",
    description:
      "A joyful birthday bundle with confetti, a mini cake topper, candle, and sweet surprise.",
    price: 41,
    category: "Birthday",
    imageUrl: image("photo-1530103862676-de8c9debad1d"),
    rating: 4.9,
    reviewCount: 136,
    featured: true,
    emoji: "🎉",
  },
];

export const getProductById = (id: string) =>
  products.find((product) => product.id === id);
