export type CardField = 'Santé' | 'Espace' | 'Énergie' | 'Science' | 'Climat' | 'Numérique'

/** real: happened (2006–2025); prospective: imagined future achievement (fiction). */
export type CardEra = 'real' | 'prospective'

export interface InventionCard {
  id: string
  year: number
  title: string
  field: CardField
  era: CardEra
  summary: string
}

export const CARDS: readonly InventionCard[] = [
  {
    id: 'hpv-vaccine',
    year: 2006,
    title: 'Vaccin contre le papillomavirus',
    field: 'Santé',
    era: 'real',
    summary:
      'Premier vaccin approuvé contre les HPV, responsables de la plupart des cancers du col de l’utérus.',
  },
  {
    id: 'ipsc',
    year: 2006,
    title: 'Cellules souches pluripotentes induites',
    field: 'Santé',
    era: 'real',
    summary:
      'Shinya Yamanaka reprogramme des cellules adultes en cellules souches, sans embryon. Prix Nobel 2012.',
  },
  {
    id: 'lhc',
    year: 2008,
    title: 'Grand collisionneur de hadrons',
    field: 'Science',
    era: 'real',
    summary:
      'Le plus grand accélérateur de particules du monde démarre au CERN, sur 27 km de circonférence.',
  },
  {
    id: 'kepler',
    year: 2009,
    title: 'Télescope spatial Kepler',
    field: 'Espace',
    era: 'real',
    summary:
      'Lancé pour chercher des planètes autour d’autres étoiles, il en a découvert plusieurs milliers.',
  },
  {
    id: 'synthetic-cell',
    year: 2010,
    title: 'Cellule à génome synthétique',
    field: 'Science',
    era: 'real',
    summary:
      'Une bactérie fonctionne avec un génome entièrement synthétisé en laboratoire (JCVI-syn1.0).',
  },
  {
    id: 'crispr',
    year: 2012,
    title: 'Ciseaux génétiques CRISPR-Cas9',
    field: 'Santé',
    era: 'real',
    summary:
      'Emmanuelle Charpentier et Jennifer Doudna décrivent un outil précis pour modifier l’ADN. Prix Nobel 2020.',
  },
  {
    id: 'higgs',
    year: 2012,
    title: 'Découverte du boson de Higgs',
    field: 'Science',
    era: 'real',
    summary:
      'Les expériences ATLAS et CMS du CERN observent la particule qui explique la masse des autres.',
  },
  {
    id: 'philae',
    year: 2014,
    title: 'Atterrissage sur une comète',
    field: 'Espace',
    era: 'real',
    summary:
      'L’atterrisseur Philae de la mission européenne Rosetta se pose sur la comète 67P/Tchourioumov-Guérassimenko.',
  },
  {
    id: 'gravitational-waves',
    year: 2015,
    title: 'Détection des ondes gravitationnelles',
    field: 'Science',
    era: 'real',
    summary:
      'LIGO capte les vibrations de l’espace-temps nées de la fusion de deux trous noirs, prédites par Einstein.',
  },
  {
    id: 'reusable-rocket',
    year: 2015,
    title: 'Fusée orbitale réutilisable',
    field: 'Espace',
    era: 'real',
    summary:
      'Le premier étage d’une fusée Falcon 9 revient se poser après un lancement orbital, ouvrant la voie à la réutilisation.',
  },
  {
    id: 'car-t',
    year: 2017,
    title: 'Thérapie cellulaire CAR-T',
    field: 'Santé',
    era: 'real',
    summary:
      'Première approbation aux États-Unis d’un traitement qui reprogramme les lymphocytes d’un patient contre sa leucémie.',
  },
  {
    id: 'black-hole-image',
    year: 2019,
    title: 'Première image d’un trou noir',
    field: 'Espace',
    era: 'real',
    summary:
      'Le réseau Event Horizon Telescope photographie l’ombre du trou noir supermassif de la galaxie M87.',
  },
  {
    id: 'mrna-vaccine',
    year: 2020,
    title: 'Vaccins à ARN messager',
    field: 'Santé',
    era: 'real',
    summary:
      'Autorisés fin 2020 contre la Covid-19, fruits des travaux de Katalin Karikó et Drew Weissman. Prix Nobel 2023.',
  },
  {
    id: 'alphafold',
    year: 2020,
    title: 'AlphaFold 2',
    field: 'Numérique',
    era: 'real',
    summary:
      'Une IA prédit la forme 3D des protéines avec une précision proche de l’expérience. Prix Nobel de chimie 2024.',
  },
  {
    id: 'malaria-vaccine',
    year: 2021,
    title: 'Vaccin contre le paludisme',
    field: 'Santé',
    era: 'real',
    summary:
      'L’OMS recommande le vaccin RTS,S pour les enfants, premier vaccin contre un parasite humain.',
  },
  {
    id: 'jwst',
    year: 2021,
    title: 'Télescope spatial James-Webb',
    field: 'Espace',
    era: 'real',
    summary:
      'Lancé le 25 décembre 2021, il observe en infrarouge les premières galaxies de l’Univers.',
  },
  {
    id: 'fusion-ignition',
    year: 2022,
    title: 'Ignition de la fusion nucléaire',
    field: 'Énergie',
    era: 'real',
    summary:
      'Le laboratoire NIF obtient plus d’énergie de fusion que l’énergie laser envoyée sur la cible.',
  },
  {
    id: 'dart',
    year: 2022,
    title: 'Déviation d’un astéroïde',
    field: 'Espace',
    era: 'real',
    summary:
      'La sonde DART percute l’astéroïde Dimorphos et modifie son orbite : une première défense planétaire.',
  },
  {
    id: 'crispr-therapy',
    year: 2023,
    title: 'Première thérapie CRISPR autorisée',
    field: 'Santé',
    era: 'real',
    summary:
      'Casgevy traite la drépanocytose et la bêta-thalassémie en corrigeant les cellules du patient.',
  },
  {
    id: 'lenacapavir',
    year: 2025,
    title: 'Prévention du VIH en deux injections par an',
    field: 'Santé',
    era: 'real',
    summary:
      'Le lénacapavir est autorisé aux États-Unis : deux injections annuelles suffisent à prévenir l’infection.',
  },
  {
    id: 'sodium-batteries',
    year: 2028,
    title: 'Batteries sodium-ion pour tous',
    field: 'Énergie',
    era: 'prospective',
    summary:
      'Des batteries sans lithium ni cobalt, fabriquées avec du sel, stockent l’énergie solaire de chaque foyer.',
  },
  {
    id: 'blood-cancer-test',
    year: 2030,
    title: 'Dépistage du cancer par prise de sang',
    field: 'Santé',
    era: 'prospective',
    summary:
      'Une simple analyse détecte des dizaines de cancers à un stade précoce, quand ils se soignent le mieux.',
  },
  {
    id: 'solar-desalination',
    year: 2031,
    title: 'Dessalement solaire à bas coût',
    field: 'Climat',
    era: 'prospective',
    summary:
      'Des membranes chauffées par le soleil rendent l’eau de mer potable pour les régions arides.',
  },
  {
    id: 'green-cement',
    year: 2033,
    title: 'Ciment bas carbone',
    field: 'Climat',
    era: 'prospective',
    summary:
      'Un ciment produit sans calcination du calcaire réduit fortement les émissions du bâtiment.',
  },
  {
    id: 'universal-flu-vaccine',
    year: 2034,
    title: 'Vaccin universel contre la grippe',
    field: 'Santé',
    era: 'prospective',
    summary: 'Un vaccin cible les parties stables du virus : plus besoin de rappel chaque hiver.',
  },
  {
    id: 'direct-air-capture',
    year: 2036,
    title: 'Captage du CO₂ à grande échelle',
    field: 'Climat',
    era: 'prospective',
    summary:
      'Des usines alimentées par des énergies renouvelables retirent des millions de tonnes de CO₂ de l’air.',
  },
  {
    id: 'universal-translation',
    year: 2038,
    title: 'Traduction instantanée universelle',
    field: 'Numérique',
    era: 'prospective',
    summary:
      'Des écouteurs traduisent toutes les langues en temps réel, y compris les langues rares.',
  },
  {
    id: 'fusion-plant',
    year: 2040,
    title: 'Centrale à fusion sur le réseau',
    field: 'Énergie',
    era: 'prospective',
    summary:
      'Une centrale à fusion fournit pour la première fois de l’électricité en continu au réseau.',
  },
  {
    id: 'printed-organs',
    year: 2042,
    title: 'Organes imprimés en 3D',
    field: 'Santé',
    era: 'prospective',
    summary:
      'Des reins bio-imprimés à partir des cellules du patient mettent fin aux listes d’attente de greffe.',
  },
  {
    id: 'biodegradable-plastics',
    year: 2044,
    title: 'Plastiques entièrement biodégradables',
    field: 'Climat',
    era: 'prospective',
    summary: 'Des polymères se décomposent en quelques semaines dans la nature, même dans l’océan.',
  },
  {
    id: 'nitrogen-fixing-cereals',
    year: 2046,
    title: 'Céréales qui fixent l’azote',
    field: 'Climat',
    era: 'prospective',
    summary:
      'Blé et riz captent l’azote de l’air comme les légumineuses : beaucoup moins d’engrais nécessaires.',
  },
]

export const REAL_CARDS = CARDS.filter((card) => card.era === 'real')

const BY_ID = new Map(CARDS.map((card) => [card.id, card]))

export function cardById(id: string): InventionCard | undefined {
  return BY_ID.get(id)
}
