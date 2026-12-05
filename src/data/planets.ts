/* ------------------------------------------------------------------ */
/*  Solar system planet data                                          */
/* ------------------------------------------------------------------ */
/*
Factual data sourced from NASA planetary science factsheets
(https://nssdc.gsfc.nasa.gov/planetary/factsheet/) and NASA Science
(https://science.nasa.gov). Diameter, distance, day, and year values are
approximate. The 3D scene's size/distance/speed values are visually scaled
for readability — they are NOT to scale.
*/

export type PlanetId = 'sun' | 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune';

export interface PlanetDatum {
  id: PlanetId;
  name: string;
  intro: string;
  diameter: string;        // approximate, real-world
  distance: string;        // approximate, real-world (from the Sun)
  day: string;             // length of day (approx Earth days/hours)
  year: string;            // length of year (approx Earth days/years)
  facts: string[];
  moons: number;
  color: string;           // hex
  // Visual scale values for the 3D scene (not to scale).
  size: number;            // sphere radius multiplier
  dist: number;            // orbital radius multiplier
  speed: number;           // orbital speed multiplier
  hasRings: boolean;
  hasMoon: boolean;
  tilt?: number;           // axial tilt (radians)
}

export const PLANET_DATA: PlanetDatum[] = [
  {
    id: 'sun',
    name: 'The Sun',
    intro: 'A G-type main-sequence star at the heart of the solar system. Its gravity holds everything in orbit.',
    diameter: '1.39M km',
    distance: '0 km (center)',
    day: '~27 days (equatorial rotation)',
    year: 'n/a',
    facts: [
      'Contains 99.8% of the solar system\'s total mass.',
      'Surface temperature about 5,500°C; core over 15 million °C.',
      'Light takes about 8 minutes to reach Earth from the Sun.',
    ],
    moons: 0,
    color: '#ffd24a',
    size: 6,
    dist: 0,
    speed: 0,
    hasRings: false,
    hasMoon: false,
  },
  {
    id: 'mercury',
    name: 'Mercury',
    intro: 'The smallest planet and the closest to the Sun. A scorched, cratered world with almost no atmosphere.',
    diameter: '4,879 km',
    distance: '57.9M km',
    day: '58.6 Earth days',
    year: '88 Earth days',
    facts: [
      'Smallest planet in the solar system.',
      'Orbits the Sun faster than any other planet.',
      'Has extreme temperature swings between day and night.',
    ],
    moons: 0,
    color: '#a5a5a5',
    size: 1.4,
    dist: 10,
    speed: 0.055,
    hasRings: false,
    hasMoon: false,
  },
  {
    id: 'venus',
    name: 'Venus',
    intro: 'A thick, toxic world hotter than Mercury despite being farther from the Sun, thanks to a runaway greenhouse effect.',
    diameter: '12,104 km',
    distance: '108.2M km',
    day: '243 Earth days (retrograde)',
    year: '225 Earth days',
    facts: [
      'Rotates backward compared to most planets.',
      'Dense carbon-dioxide atmosphere with sulfuric-acid clouds.',
      'Often called Earth\'s "sister planet" due to similar size.',
    ],
    moons: 0,
    color: '#e3bb76',
    size: 1.9,
    dist: 14,
    speed: 0.04,
    hasRings: false,
    hasMoon: false,
  },
  {
    id: 'earth',
    name: 'Earth',
    intro: 'Our blue home — oceans, life, and one Moon. The only known world with liquid surface water and life.',
    diameter: '12,742 km',
    distance: '149.6M km',
    day: '24 hours',
    year: '365.25 Earth days',
    facts: [
      'Only known planet to support life.',
      'About 71% of the surface is covered by water.',
      'Has one natural satellite: the Moon.',
    ],
    moons: 1,
    color: '#22a6ff',
    size: 2.0,
    dist: 18,
    speed: 0.03,
    hasRings: false,
    hasMoon: true,
  },
  {
    id: 'mars',
    name: 'Mars',
    intro: 'The red planet, home to Olympus Mons — the solar system\'s tallest volcano — and a thin carbon-dioxide atmosphere.',
    diameter: '6,779 km',
    distance: '227.9M km',
    day: '24.6 hours',
    year: '687 Earth days',
    facts: [
      'Home to Olympus Mons, the tallest volcano in the solar system.',
      'Known as the Red Planet due to iron-oxide rich soil.',
      'Has two small moons: Phobos and Deimos.',
    ],
    moons: 2,
    color: '#e2674a',
    size: 1.7,
    dist: 23,
    speed: 0.024,
    hasRings: false,
    hasMoon: false,
  },
  {
    id: 'jupiter',
    name: 'Jupiter',
    intro: 'A gas giant of swirling storms and many moons. The Great Red Spot is a storm larger than Earth.',
    diameter: '139,820 km',
    distance: '778.5M km',
    day: '9.9 hours',
    year: '11.9 Earth years',
    facts: [
      'Largest planet in the solar system.',
      'The Great Red Spot is a centuries-old storm.',
      'Has dozens of moons, including the four Galilean satellites.',
    ],
    moons: 95,
    color: '#d4a373',
    size: 4.2,
    dist: 33,
    speed: 0.012,
    hasRings: false,
    hasMoon: false,
  },
  {
    id: 'saturn',
    name: 'Saturn',
    intro: 'Famous for its vast, icy rings made of ice, rock, and dust. A gas giant with many diverse moons.',
    diameter: '116,460 km',
    distance: '1.43B km',
    day: '10.7 hours',
    year: '29.4 Earth years',
    facts: [
      'Rings are made of ice, rock, and dust particles.',
      'Least dense planet; it would float in water.',
      'Titan is its largest moon with a thick atmosphere.',
    ],
    moons: 146,
    color: '#c9a65c',
    size: 3.8,
    dist: 42,
    speed: 0.009,
    hasRings: true,
    hasMoon: false,
    tilt: 0.35,
  },
  {
    id: 'uranus',
    name: 'Uranus',
    intro: 'An ice giant spinning on its side, nearly perpendicular to its orbit, giving it extreme seasonal cycles.',
    diameter: '50,724 km',
    distance: '2.87B km',
    day: '17.2 hours',
    year: '84 Earth years',
    facts: [
      'Spins on its side, with an axial tilt near 98°.',
      'Pale blue-green from methane in its atmosphere.',
      'Has a faint ring system and 28 known moons.',
    ],
    moons: 28,
    color: '#bbe1e4',
    size: 3.0,
    dist: 50,
    speed: 0.0065,
    hasRings: false,
    hasMoon: false,
  },
  {
    id: 'neptune',
    name: 'Neptune',
    intro: 'Deep blue winds at the edge of the solar system. The windiest planet, with supersonic gusts.',
    diameter: '49,244 km',
    distance: '4.5B km',
    day: '16.1 hours',
    year: '164.8 Earth years',
    facts: [
      'Windiest planet, with supersonic storms.',
      'Deep blue color comes from atmospheric methane.',
      'Visited by Voyager 2 in 1989.',
    ],
    moons: 16,
    color: '#5b7dff',
    size: 3.0,
    dist: 57,
    speed: 0.005,
    hasRings: false,
    hasMoon: false,
  },
];

export const getPlanet = (id: PlanetId) => PLANET_DATA.find((p) => p.id === id)!;
export const planetsOnly = PLANET_DATA.filter((p) => p.id !== 'sun');
