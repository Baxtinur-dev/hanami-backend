require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./database/db');

console.log('🌱 Seed boshlanmoqda...');

// Admin foydalanuvchi
const hash = bcrypt.hashSync('admin123', 12);
db.prepare(`
  INSERT OR IGNORE INTO users (name, email, password, role)
  VALUES (?, ?, ?, ?)
`).run('Admin', 'admin@hanami.uz', hash, 'admin');

// Namuna animalar
const animes = [
  {
    title: "Frieren: Beyond Journey's End",
    title_jp: '葬送のフリーレン',
    mal_id: 52991,
    synopsis: 'Elfa sehrgar Frieren vafot etgan sherigini xotirlash orqali o\'zining ma\'nosini izlaydi.',
    img: 'photo-1584824486509-112e4181ff6b',
    score: 9.4,
    rank: 1,
    episodes: 28,
    status: 'finished',
    season: 'fall',
    year: 2023,
    studio: 'Madhouse',
    type: 'TV',
    featured: 1,
    genres: ['Fantasy', 'Drama', 'Adventure']
  },
  {
    title: 'Solo Leveling',
    title_jp: '俺だけレベルアップな件',
    mal_id: 47269,
    synopsis: 'Dunyoning eng kuchsiz ovchisi to\'satdan eng kuchli sehrga ega bo\'lib qoladi.',
    img: 'photo-1534796636912-3b95b3ab5986',
    score: 9.2,
    rank: 2,
    episodes: 12,
    status: 'airing',
    season: 'winter',
    year: 2024,
    studio: 'A-1 Pictures',
    type: 'TV',
    featured: 1,
    genres: ['Action', 'Fantasy', 'Adventure']
  },
  {
    title: 'Vinland Saga Season 2',
    title_jp: 'ヴィンランド・サガ Season2',
    mal_id: 49387,
    synopsis: 'Thorfinn urushdan keyin tinchlikni qidirib, o\'zini qayta kashf etadi.',
    img: 'photo-1555487505-8603a1a69755',
    score: 9.1,
    rank: 3,
    episodes: 24,
    status: 'finished',
    season: 'winter',
    year: 2023,
    studio: 'MAPPA',
    type: 'TV',
    featured: 0,
    genres: ['Drama', 'Action', 'Historical']
  },
  {
    title: 'Spy × Family',
    title_jp: 'SPY×FAMILY',
    mal_id: 50265,
    synopsis: 'Josus, soxta oila tuzib, o\'z maqsadini yashiradi — lekin hamma yashiriq narsasi bor.',
    img: 'photo-1516979187457-637abb4f9353',
    score: 8.9,
    rank: 4,
    episodes: 25,
    status: 'airing',
    season: 'spring',
    year: 2022,
    studio: 'Wit Studio',
    type: 'TV',
    featured: 1,
    genres: ['Comedy', 'Action', 'Slice of Life']
  },
  {
    title: 'Dandadan',
    title_jp: 'ダンダダン',
    mal_id: 55791,
    synopsis: 'Momo va Okarun g\'ayritabiiy kuchlar bilan to\'qnashib, birga kurashishga majbur bo\'ladi.',
    img: 'photo-1571167530149-c1105da4c2c0',
    score: 8.7,
    rank: 5,
    episodes: 12,
    status: 'finished',
    season: 'fall',
    year: 2024,
    studio: 'Science SARU',
    type: 'TV',
    featured: 1,
    genres: ['Action', 'Sci-Fi', 'Comedy', 'Romance']
  },
];

const insertAnime = db.prepare(`
  INSERT OR IGNORE INTO anime
    (title, title_jp, mal_id, synopsis, img, score, rank, episodes, status, season, year, studio, type, featured)
  VALUES
    (@title, @title_jp, @mal_id, @synopsis, @img, @score, @rank, @episodes, @status, @season, @year, @studio, @type, @featured)
`);
const insertGenre = db.prepare(`
  INSERT OR IGNORE INTO anime_genres (anime_id, genre) VALUES (?, ?)
`);
const findAnime = db.prepare(`SELECT id FROM anime WHERE mal_id = ?`);

for (const a of animes) {
  insertAnime.run(a);
  const row = findAnime.get(a.mal_id);
  if (row) {
    for (const g of a.genres) insertGenre.run(row.id, g);
  }
}

console.log('✅ Seed tayyor! Admin: admin@hanami.uz / admin123');
process.exit(0);
