import { getCurrentLang, type Lang } from '../i18n/messages';
import type { TripPlan } from '../types/trip';
import { DEMO_CARDS, DEMO_TRIPS, type DemoCardMeta } from './demos';

/**
 * Traducciones al inglés de las demos. El español vive en demos.ts (fuente de
 * verdad de costos, horarios y coordenadas); acá solo hay textos, por id.
 */

interface StopText {
  placeName?: string;
  neighborhood?: string;
  description: string;
  altName?: string;
  altReason?: string;
}

interface TripText {
  userPrompt: string;
  destination: string;
  country: string;
  seasonContext: string;
  packingTips: string[];
  days: Record<number, { themeTitle: string; weatherNote: string }>;
  stops: Record<string, StopText>;
}

type CardText = Pick<DemoCardMeta, 'badge' | 'title' | 'summary' | 'climateMeta' | 'imageAlt'>;

const CARDS_EN: Record<string, CardText> = {
  'buenos-aires-invierno': {
    badge: 'FEATURED DEMO',
    title: 'Buenos Aires in Winter',
    summary:
      '3 days · Recoleta, Palermo, San Telmo and Av. Corrientes with warm shelters at sunset.',
    climateMeta: '8°C–15°C · Light 18:05',
    imageAlt: 'Buenos Aires in winter',
  },
  'tokio-primavera': {
    badge: 'BACKPACKER',
    title: 'Tokyo in Spring',
    summary: '4 days · Yanaka, Asakusa, cherry-blossom parks at dawn and street markets.',
    climateMeta: '12°C–20°C · Light 18:15',
    imageAlt: 'Tokyo in spring',
  },
  'lisboa-otono': {
    badge: 'COMFORT',
    title: 'Lisbon in Autumn',
    summary: '3 days · Alfama viewpoints, historic tram, Chiado and indoor fado evenings.',
    climateMeta: '15°C–22°C · Light 17:45',
    imageAlt: 'Lisbon in autumn',
  },
};

const TRIPS_EN: Record<string, TripText> = {
  'buenos-aires-invierno': {
    userPrompt: 'I want to visit Buenos Aires in mid-winter for 3 days with $320 USD',
    destination: 'Buenos Aires',
    country: 'Argentina',
    seasonContext: 'Mid-Winter (July) · 8°C–15°C · Sunset 18:05',
    packingTips: ['Thermal coat', 'SUBE transit card', 'Compact umbrella', 'Comfortable shoes'],
    days: {
      1: {
        themeTitle: 'Recoleta & Palermo',
        weatherNote:
          'Sunny morning (14°C), ideal for outdoor stops before 16:30; warm shelters after dark.',
      },
      2: {
        themeTitle: 'San Telmo & Puerto Madero',
        weatherNote:
          'Windy day by the river (11°C); morning walk in Puerto Madero and an indoor afternoon in San Telmo.',
      },
      3: {
        themeTitle: 'Historic Center & Av. Corrientes',
        weatherNote:
          'Last cultural day in historic interiors and classic cafés, closing on Av. Corrientes.',
      },
    },
    stops: {
      'd1-1': {
        placeName: 'Recoleta Cemetery',
        description: 'Open-air architectural walk making the most of direct morning sunlight.',
        altName: 'Basílica del Pilar & Feria Francia (Free)',
        altReason: 'Free entry right next door, with colonial architecture.',
      },
      'd1-2': {
        description: 'Classic lunch of Salta-style empanadas and hot winter locro stew.',
        altName: 'Grab-and-go empanadas at La Cocina',
        altReason: 'Same traditional area, half the price.',
      },
      'd1-3': {
        placeName: 'Japanese Garden & Rose Garden',
        description: 'Stroll among bridges and lakes before temperatures drop at 16:30.',
        altName: 'Tres de Febrero Park & Rose Garden (Free)',
        altReason: 'Free, open access by the Palermo lakes.',
      },
      'd1-4': {
        description:
          'Warm sunset shelter in the former theater turned bookstore, with coffee on the stage.',
        altName: 'El Ateneo walk-through + cortado coffee',
        altReason: 'Just a coffee at the bar while enjoying the historic theater.',
      },
      'd1-5': {
        placeName: 'Don Julio Steakhouse (Bar seat)',
        description: 'Dinner of Argentine cuts and Malbec in a cozy setting.',
        altName: 'La Hormiga Steakhouse (Palermo)',
        altReason: 'Generous neighborhood portions at half the cost.',
      },
      'd2-1': {
        placeName: 'Puente de la Mujer & Docks',
        description: 'Open walk along the docks in the mid-morning sun.',
      },
      'd2-2': {
        placeName: 'San Telmo Market',
        description: 'Indoor lunch among historic antique stalls and gourmet choripán.',
        altName: 'Classic choripán to go at the market',
        altReason: 'Traditional stall inside the same covered market.',
      },
      'd2-3': {
        placeName: 'Museum of Modern Art (MAMBA)',
        description: 'Contemporary exhibitions in a climate-controlled former industrial building.',
        altName: 'Defensa galleries & Plaza Dorrego (Free)',
        altReason: 'Free stroll through colonial passages and antique shops.',
      },
      'd2-4': {
        placeName: 'La Poesía Classic Café',
        description: 'Afternoon tea with warm medialunas as the sun goes down.',
      },
      'd2-5': {
        placeName: 'Tango Show at Bar Sur',
        description: 'Intimate milonga and live orchestra on a traditional corner.',
        altName: 'La Catedral Milonga (Entry + class)',
        altReason: 'Local atmosphere and much cheaper.',
      },
      'd3-1': {
        placeName: 'Plaza de Mayo & Cabildo',
        description: 'Morning walk through the historic heart and the Metropolitan Cathedral.',
      },
      'd3-2': {
        description: 'Hot chocolate with churros at the oldest café in Buenos Aires.',
        altName: 'Café La Puerto Rico (cortado + medialunas)',
        altReason: 'Historic classic café 4 blocks away with no tourist line.',
      },
      'd3-3': {
        placeName: 'Teatro Colón (Guided Tour)',
        description: 'Indoor tour of the most important opera house in South America.',
        altName: 'Palacio Libertad / CCK (Free)',
        altReason: 'Monumental architecture and cultural exhibits at no cost.',
      },
      'd3-4': {
        description:
          'Porteño pan pizza with mozzarella and fugazzeta before saying goodbye to the city.',
      },
    },
  },
  'tokio-primavera': {
    userPrompt: '4 days in Tokyo in spring, backpacker style, with $400 USD',
    destination: 'Tokyo',
    country: 'Japan',
    seasonContext: 'Spring (April) · 12°C–20°C · Sunset 18:15',
    packingTips: ['Suica/Pasmo card', 'Light jacket', 'Walking shoes', 'Cash in yen'],
    days: {
      1: {
        themeTitle: 'Asakusa & Ueno under the cherry blossoms',
        weatherNote: 'Mild morning, ideal for sakura gardens before the afternoon breeze.',
      },
      2: {
        themeTitle: 'Yanaka & Shibuya at sunset',
        weatherNote: 'Clear afternoon for viewpoints and traditional alleys.',
      },
      3: {
        themeTitle: 'Tsukiji, Ginza & Akihabara',
        weatherNote: 'Morning market followed by covered arcades in the afternoon.',
      },
      4: {
        themeTitle: 'Toyosu, Odaiba & Tokyo Tower',
        weatherNote: 'Indoor immersive art and the open bay until sunset.',
      },
    },
    stops: {
      'tk1-1': {
        placeName: 'Senso-ji Temple & Nakamise',
        description: 'Early visit without crowds in the soft morning light.',
      },
      'tk1-2': {
        placeName: 'Ueno Park & Cherry Blossom Walk',
        description: 'Hanami under hundreds of blooming cherry trees and open ponds.',
      },
      'tk1-3': {
        placeName: 'Ameyoko Market',
        description: 'Street lunch of donburi and skewers under the train tracks.',
        altName: 'Onigiri and bento at a local market',
        altReason: 'Quick takeaway lunch on the same street.',
      },
      'tk1-4': {
        placeName: 'Tokyo National Museum',
        description: 'Samurai art and national treasures in climate-controlled galleries at dusk.',
        altName: 'Toshogu Shrine grounds (Free)',
        altReason: 'Free access to the stone-lantern grounds.',
      },
      'tk2-1': {
        placeName: 'Historic Yanaka Ginza',
        description: 'Pedestrian streets of old Tokyo, shrines and traditional sweets.',
      },
      'tk2-2': {
        placeName: 'Meiji Jingu Shrine & Yoyogi Park',
        description: 'Sacred cedar forest and an outdoor spring stroll.',
      },
      'tk2-3': {
        placeName: 'Shibuya Sky Observatory',
        description: '360° panorama of the city lighting up at dusk.',
        altName: 'Free Metropolitan Government Observatory (Shinjuku)',
        altReason: 'Panoramic views at no cost from the 45th floor.',
      },
      'tk3-1': {
        placeName: 'Tsukiji Outer Market',
        description: 'Breakfast of tamagoyaki, matcha and fresh sushi at street stalls.',
        altName: 'Tamagoyaki + green tea tasting',
        altReason: 'Iconic market bites for less than half.',
      },
      'tk3-2': {
        placeName: 'Hamarikyu Gardens',
        description: 'Historic bayside garden with a teahouse over the pond.',
      },
      'tk3-3': {
        description: 'Retro video game, manga shops and themed cafés, all indoors.',
        altName: 'Arcade and retro shop-window crawl',
        altReason: 'The full visual experience, spending only on tokens.',
      },
      'tk4-1': {
        description: 'Immersive water and mirror installations in climate-controlled galleries.',
        altName: 'Hama-rikyu Palace Garden (Free with pass)',
        altReason: 'Historic waterside garden a short tram ride away.',
      },
      'tk4-2': {
        placeName: 'Toyosu Market',
        description: 'Fresh sushi lunch at the market that replaced Tsukiji.',
        altName: 'Bento and onigiri by the bay',
        altReason: 'Fresh konbini food on the waterfront promenade.',
      },
      'tk4-3': {
        placeName: 'Odaiba & Unicorn Gundam Statue',
        description: 'Stroll around the artificial island with views of the bay and Rainbow Bridge.',
      },
      'tk4-4': {
        placeName: 'Shiba Park & Tokyo Tower',
        description: 'Closing at dusk with the tower lit up from the park.',
        altName: 'Shiba Park outdoors with tower view (Free)',
        altReason: 'The best night photos are taken from the park.',
      },
    },
  },
  'lisboa-otono': {
    userPrompt: '3 days in Lisbon in autumn, comfort style, with $650 USD',
    destination: 'Lisbon',
    country: 'Portugal',
    seasonContext: 'Autumn (October) · 15°C–22°C · Sunset 17:45',
    packingTips: ['Non-slip shoes for cobblestones', 'Windbreaker', 'Sunglasses'],
    days: {
      1: {
        themeTitle: 'Alfama, Viewpoints & Fado',
        weatherNote: 'Gentle Atlantic breeze (19°C); viewpoints before 17:30 and dinner with fado.',
      },
      2: {
        themeTitle: 'Belém by the Tagus',
        weatherNote: 'Bright day by the estuary; outdoor monuments until mid-afternoon.',
      },
      3: {
        themeTitle: 'Chiado, Bairro Alto & LX Factory',
        weatherNote: 'Overcast afternoon, ideal for viewpoints, bookstores and tavern fado.',
      },
    },
    stops: {
      'lx1-1': {
        description: 'Medieval walls with panoramic views of the Tagus under the morning sun.',
        altName: 'Santa Luzia & Portas do Sol Viewpoints (Free)',
        altReason: 'The best views over Alfama and the river, no ticket needed.',
      },
      'lx1-2': {
        description: 'Seasonal Portuguese petiscos at a traditional tavern.',
        altName: 'Traditional bifana at O Trevo',
        altReason: 'Local classic steps from Praça Luís de Camões.',
      },
      'lx1-3': {
        placeName: 'Fado House in Alfama',
        description: 'Portuguese dinner with guitars and fado voices in a vaulted room.',
        altName: 'Tasca do Chico (pay as you go)',
        altReason: 'Authentic fado vadio paying only for drinks and tapas.',
      },
      'lx2-1': {
        placeName: 'Jerónimos Monastery',
        description: 'Manueline limestone cloister lit by the morning sun.',
        altName: 'Church of Santa Maria de Belém (Free)',
        altReason: 'Free access to the main naves of the monastery.',
      },
      'lx2-2': {
        description: 'Freshly baked pastéis de nata with cinnamon in tiled rooms.',
      },
      'lx2-3': {
        placeName: 'Belém Tower & Riverside Walk',
        description: 'Walk along the Tagus with a view of the 25 de Abril Bridge.',
        altName: 'Gardens and outdoor promenade facing the tower',
        altReason: 'The iconic view is from the waterfront.',
      },
      'lx3-1': {
        description: 'Open-air Gothic ruins and an indoor archaeological museum.',
        altName: 'Carmo Viewpoint and outer ruins',
        altReason: "The ruins can be admired for free from the convent's terrace.",
      },
      'lx3-2': {
        description: "Lunch of local chefs' petiscos in the covered market.",
        altName: 'Bifana and beer at a Cais do Sodré tasca',
        altReason: 'Neighborhood classic two streets from the market.',
      },
      'lx3-3': {
        description: 'Historic funicular and views of the Tagus from the viewpoint.',
        altName: 'Walk up the Bica stairs (Free)',
        altReason: 'The same viewpoint is reached on foot among azulejos.',
      },
      'lx3-4': {
        placeName: 'LX Factory & Ler Devagar Bookstore',
        description: 'Former factory turned into a bookstore and indoor galleries.',
      },
      'lx3-5': {
        placeName: 'Traditional tasca in Bairro Alto',
        description: 'Dinner of bacalhau and vinho verde in a tavern with fado vadio.',
        altName: 'Petiscos and fado vadio at an Alfama tasca',
        altReason: 'Minimum spend with live neighborhood music.',
      },
    },
  },
};

const DEMO_SLUG_SUFFIX = /-[0-9a-f]{6}$/;

/** Demo de la que deriva un slug (la demo misma o una variante guardada). */
function findDemoBase(slug: string): TripPlan | null {
  return (
    DEMO_TRIPS.find((trip) => trip.slug === slug) ??
    DEMO_TRIPS.find((trip) => trip.slug === slug.replace(DEMO_SLUG_SUFFIX, '')) ??
    null
  );
}

export function getDemoCards(lang: Lang = getCurrentLang()): DemoCardMeta[] {
  if (lang === 'es') return DEMO_CARDS;
  return DEMO_CARDS.map((card) => ({ ...card, ...CARDS_EN[card.slug] }));
}

/**
 * Traduce los textos de un viaje basado en una demo, conservando las ediciones
 * del usuario (paradas intercambiadas o eliminadas). Otros viajes no cambian.
 */
export function localizeDemoTrip(plan: TripPlan, lang: Lang = getCurrentLang()): TripPlan {
  const base = findDemoBase(plan.slug);
  if (!base) return plan;
  const en = lang === 'en' ? TRIPS_EN[base.slug] : undefined;
  const baseStops = new Map(base.days.flatMap((day) => day.stops).map((s) => [s.id, s]));
  const baseDays = new Map(base.days.map((day) => [day.dayNumber, day]));

  return {
    ...plan,
    userPrompt: en?.userPrompt ?? base.userPrompt,
    destination: en?.destination ?? base.destination,
    country: en?.country ?? base.country,
    seasonContext: en?.seasonContext ?? base.seasonContext,
    packingTips: en?.packingTips ?? base.packingTips,
    days: plan.days.map((day) => {
      const baseDay = baseDays.get(day.dayNumber);
      const dayText = en?.days[day.dayNumber];
      return {
        ...day,
        themeTitle: dayText?.themeTitle ?? baseDay?.themeTitle ?? day.themeTitle,
        weatherNote: dayText?.weatherNote ?? baseDay?.weatherNote ?? day.weatherNote,
        stops: day.stops.map((stop) => {
          const baseStop = baseStops.get(stop.id);
          if (!baseStop) return stop;
          const text = en?.stops[stop.id];
          const alt = baseStop.budgetAlternative
            ? {
                ...baseStop.budgetAlternative,
                name: text?.altName ?? baseStop.budgetAlternative.name,
                reason: text?.altReason ?? baseStop.budgetAlternative.reason,
              }
            : null;
          const placeName = text?.placeName ?? baseStop.placeName;
          const description = text?.description ?? baseStop.description;
          return {
            ...stop,
            neighborhood: text?.neighborhood ?? baseStop.neighborhood,
            budgetAlternative: alt,
            // Si ya se cambió por la alternativa, se muestran sus textos.
            placeName: stop.swapped && alt ? alt.name : placeName,
            description: stop.swapped && alt ? alt.reason || description : description,
          };
        }),
      };
    }),
  };
}

/** Copia traducida de una demo por su slug exacto, o null si no es demo. */
export function getDemoTripForSlug(slug: string, lang: Lang = getCurrentLang()): TripPlan | null {
  const demo = DEMO_TRIPS.find((trip) => trip.slug === slug);
  return demo ? localizeDemoTrip(structuredClone(demo), lang) : null;
}

export const DEMO_TRANSLATIONS_EN = { cards: CARDS_EN, trips: TRIPS_EN };
