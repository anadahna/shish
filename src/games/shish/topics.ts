/**
 * SHISH topic cards.
 *
 * Every topic needs a name and EXACTLY 16 words (they're shown as a 4×4 grid).
 * Want to add your own? Copy a block, change it, open a pull request. That's it!
 */
export type Topic = { name: string; words: string[] };

export const TOPICS: Topic[] = [
  {
    name: "Breakfast",
    words: [
      "Pancakes", "Waffles", "Cereal", "Toast",
      "Bacon", "Omelette", "Yogurt", "Bagel",
      "Croissant", "Porridge", "Smoothie", "Hash Browns",
      "French Toast", "Granola", "Avocado Toast", "Coffee",
    ],
  },
  {
    name: "Superpowers",
    words: [
      "Flying", "Invisibility", "Telepathy", "Time Travel",
      "Super Strength", "Teleporting", "Healing", "Shape-shifting",
      "X-ray Vision", "Super Speed", "Mind Control", "Talking to Animals",
      "Breathing Underwater", "Freezing Time", "Fire Powers", "Immortality",
    ],
  },
  {
    name: "Jobs",
    words: [
      "Doctor", "Teacher", "Chef", "Pilot",
      "Firefighter", "Lawyer", "Farmer", "Plumber",
      "Dentist", "Astronaut", "Barista", "Detective",
      "Mechanic", "Photographer", "Librarian", "DJ",
    ],
  },
  {
    name: "In the Fridge",
    words: [
      "Milk", "Butter", "Eggs", "Cheese",
      "Ketchup", "Pickles", "Leftovers", "Juice",
      "Lettuce", "Mayo", "Hot Sauce", "Kimchi",
      "Ham", "Tofu", "Lemons", "Ice Cubes",
    ],
  },
  {
    name: "At the Beach",
    words: [
      "Sandcastle", "Sunscreen", "Seagull", "Surfboard",
      "Towel", "Crab", "Lifeguard", "Ice Cream",
      "Shells", "Umbrella", "Volleyball", "Flip-flops",
      "Waves", "Sunburn", "Snorkel", "Pier",
    ],
  },
  {
    name: "Desserts",
    words: [
      "Cheesecake", "Brownie", "Tiramisu", "Donut",
      "Macaron", "Churros", "Mochi", "Apple Pie",
      "Cupcake", "Crème Brûlée", "Gelato", "Bingsu",
      "Cookie", "Pudding", "Pavlova", "Fudge",
    ],
  },
  {
    name: "Musical Instruments",
    words: [
      "Piano", "Guitar", "Drums", "Violin",
      "Trumpet", "Flute", "Saxophone", "Harp",
      "Cello", "Ukulele", "Banjo", "Accordion",
      "Tambourine", "Bagpipes", "Harmonica", "Triangle",
    ],
  },
  {
    name: "Sports",
    words: [
      "Soccer", "Basketball", "Tennis", "Golf",
      "Swimming", "Boxing", "Baseball", "Skiing",
      "Volleyball", "Surfing", "Bowling", "Fencing",
      "Rugby", "Archery", "Badminton", "Cycling",
    ],
  },
  {
    name: "Kitchen Stuff",
    words: [
      "Spatula", "Whisk", "Blender", "Toaster",
      "Frying Pan", "Ladle", "Grater", "Microwave",
      "Rolling Pin", "Chopsticks", "Kettle", "Oven Mitt",
      "Colander", "Peeler", "Rice Cooker", "Air Fryer",
    ],
  },
  {
    name: "Fantasy Creatures",
    words: [
      "Dragon", "Unicorn", "Mermaid", "Goblin",
      "Vampire", "Werewolf", "Fairy", "Troll",
      "Phoenix", "Centaur", "Ghost", "Giant",
      "Elf", "Kraken", "Griffin", "Zombie",
    ],
  },
  {
    name: "At the Gym",
    words: [
      "Treadmill", "Dumbbells", "Yoga Mat", "Protein Shake",
      "Squats", "Locker Room", "Personal Trainer", "Sauna",
      "Push-ups", "Rowing Machine", "Kettlebell", "Mirror Selfie",
      "Spin Class", "Bench Press", "Water Bottle", "Stretching",
    ],
  },
  {
    name: "Road Trip",
    words: [
      "Gas Station", "Playlist", "Snacks", "Map",
      "Traffic", "Motel", "Flat Tire", "Toll Booth",
      "Rest Stop", "Sunglasses", "Billboard", "Car Sick",
      "Shotgun", "Detour", "Speeding Ticket", "Souvenir",
    ],
  },
  {
    name: "Apps & Internet",
    words: [
      "Instagram", "TikTok", "YouTube", "Google Maps",
      "Spotify", "Netflix", "Wikipedia", "Discord",
      "WhatsApp", "Uber", "Reddit", "Pinterest",
      "Zoom", "Amazon", "Duolingo", "Snapchat",
    ],
  },
  {
    name: "School",
    words: [
      "Homework", "Recess", "Detention", "Cafeteria",
      "Pop Quiz", "Locker", "Field Trip", "Report Card",
      "Prom", "Chalkboard", "Principal", "Gym Class",
      "Backpack", "Science Fair", "Yearbook", "Summer Break",
    ],
  },
  {
    name: "Space",
    words: [
      "Moon", "Mars", "Black Hole", "Comet",
      "Astronaut", "Rocket", "Saturn", "Alien",
      "Milky Way", "Telescope", "Meteor", "Space Station",
      "Sun", "Galaxy", "UFO", "Gravity",
    ],
  },
  {
    name: "Clothes",
    words: [
      "Hoodie", "Jeans", "Sneakers", "Scarf",
      "Tuxedo", "Pajamas", "Raincoat", "Beanie",
      "Socks", "Bikini", "Overalls", "Blazer",
      "Crop Top", "Sandals", "Mittens", "Tie",
    ],
  },
  {
    name: "Halloween",
    words: [
      "Pumpkin", "Witch", "Candy", "Costume",
      "Skeleton", "Haunted House", "Bat", "Spider Web",
      "Mummy", "Black Cat", "Cauldron", "Trick or Treat",
      "Graveyard", "Broomstick", "Scarecrow", "Full Moon",
    ],
  },
  {
    name: "Party Time",
    words: [
      "Karaoke", "Balloons", "Cake", "DJ",
      "Confetti", "Piñata", "Pizza", "Dance Floor",
      "Party Hat", "Fireworks", "Photo Booth", "Board Games",
      "Disco Ball", "Champagne", "Presents", "Hangover",
    ],
  },
  {
    name: "Pets",
    words: [
      "Dog", "Cat", "Hamster", "Goldfish",
      "Parrot", "Rabbit", "Turtle", "Snake",
      "Guinea Pig", "Ferret", "Hedgehog", "Lizard",
      "Chinchilla", "Tarantula", "Axolotl", "Pony",
    ],
  },
  {
    name: "Weather",
    words: [
      "Rain", "Snow", "Thunder", "Rainbow",
      "Fog", "Hurricane", "Heatwave", "Hail",
      "Tornado", "Drizzle", "Blizzard", "Sunshine",
      "Lightning", "Humidity", "Breeze", "Monsoon",
    ],
  },
];

// Sanity check so a typo in a PR gets caught immediately.
for (const t of TOPICS) {
  if (t.words.length !== 16) {
    throw new Error(`Topic "${t.name}" has ${t.words.length} words — it needs exactly 16.`);
  }
}
