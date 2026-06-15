export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  artwork: string;
  url: string;
  duration: number; // in seconds
  explicit?: boolean;
}

export const API_BASE_URL = "https://api-umber-five-69.vercel.app";

export const TRACKS: Track[] = [
  {
    id: "1",
    title: "Midnight Drive",
    artist: "Synthwave Horizon",
    album: "Neon Dreams",
    artwork: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=500&q=80",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3",
    duration: 372
  },
  {
    id: "2",
    title: "Lazy Sunday Lofi",
    artist: "Lofi Dreamer",
    album: "Coffee & Rain",
    artwork: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=500&q=80",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3",
    duration: 425
  },
  {
    id: "3",
    title: "Acoustic Sunset",
    artist: "Clara & The Strings",
    album: "Golden Hour Vibes",
    artwork: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=500&q=80",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3",
    duration: 344
  },
  {
    id: "4",
    title: "Cyberpunk Alley",
    artist: "Grid Runner",
    album: "System Hack",
    artwork: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=500&q=80",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3",
    duration: 302
  },
  {
    id: "5",
    title: "Electronic Night",
    artist: "Beat Mechanics",
    album: "Pulse Rate",
    artwork: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=500&q=80",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-5.mp3",
    duration: 363
  },
  {
    id: "6",
    title: "Chill Jazz Lounge",
    artist: "The Blue Note Quartet",
    album: "Late Night Sax",
    artwork: "https://images.unsplash.com/photo-1487180142328-054b783fc471?w=500&q=80",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-6.mp3",
    duration: 356
  },
  {
    id: "7",
    title: "Summer Dance Anthems",
    artist: "Solaris Club",
    album: "Ibiza Breeze",
    artwork: "https://images.unsplash.com/photo-1506157786151-b8491531f063?w=500&q=80",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3",
    duration: 430
  },
  {
    id: "8",
    title: "Deep Focus Ambient",
    artist: "Nirvana Waves",
    album: "Minds Eye",
    artwork: "https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?w=500&q=80",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-8.mp3",
    duration: 318
  }
];

export const GENRES = [
  { id: "g1", title: "Pop", color: "#E1118C", image: "https://images.unsplash.com/photo-1484755560695-a4c748721cd6?w=150&q=80" },
  { id: "g2", title: "Hip-Hop", color: "#BC5900", image: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=150&q=80" },
  { id: "g3", title: "Rock", color: "#E91429", image: "https://images.unsplash.com/photo-1498038432885-c6f3f1b912ee?w=150&q=80" },
  { id: "g4", title: "Electronic", color: "#77212E", image: "https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=150&q=80" },
  { id: "g5", title: "Lofi", color: "#1E3264", image: "https://images.unsplash.com/photo-1518609878373-06d740f60d8b?w=150&q=80" },
  { id: "g6", title: "Focus", color: "#503750", image: "https://images.unsplash.com/photo-1528459801416-a9e53bbf4e17?w=150&q=80" },
  { id: "g7", title: "Chill", color: "#006450", image: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=150&q=80" },
  { id: "g8", title: "Jazz", color: "#8D67AB", image: "https://images.unsplash.com/photo-1487180142328-054b783fc471?w=150&q=80" },
];
