// Pollination Day: pick parents, keep stray pollen out, read the ear.
//
// Real maize genes. A kernel's endosperm gets the mother's allele (twice) and
// one from the pollen, so what you see depends on both. The kernel's skin
// (pericarp) is the mother's own tissue, so pollen can't change it this season.
// Simplified: genes in one order sort independently, and any other genes needed
// for color work normally.

export type Gene = 'c1' | 'su1' | 'sh2' | 'r1' | 'bz1' | 'ac' | 'p1'
/** '+' dominant (for ac: Ac present), '-' recessive, 'm' bz1 with Ds in it */
export type Allele = '+' | '-' | 'm'
export type Plant = Partial<Record<Gene, `${Allele}${Allele}`>>
type Gamete = Partial<Record<Gene, Allele>>

export const LABEL: Record<Gene, Partial<Record<Allele, string>>> = {
  c1: { '+': 'C1', '-': 'c1' },
  su1: { '+': 'Su1', '-': 'su1' },
  sh2: { '+': 'Sh2', '-': 'sh2' },
  r1: { '+': 'R1', '-': 'r1' },
  bz1: { '+': 'Bz1', '-': 'bz1', m: 'bz1-m' },
  ac: { '+': 'Ac', '-': '--' },
  p1: { '+': 'P1', '-': 'p1' },
}

export type Kind =
  | 'purple'
  | 'yellow'
  | 'purpleSweet'
  | 'sweet'
  | 'super'
  | 'mottled'
  | 'bronze'
  | 'spotted'
  | 'red'
export type Mix = Partial<Record<Kind, number>>
export const KIND_NAMES: Record<Kind, string> = {
  purple: 'PURPLE',
  yellow: 'YELLOW',
  purpleSweet: 'PURPLE SWEET',
  sweet: 'SWEET',
  super: 'SUPERSWEET',
  mottled: 'MOTTLED',
  bronze: 'BRONZE',
  spotted: 'SPOTTED',
  red: 'RED',
}
export const KINDS = Object.keys(KIND_NAMES) as Kind[]

/** The neighbor's field corn: plain yellow starchy dent. */
const STRAY: Gamete = {
  c1: '-',
  su1: '+',
  sh2: '+',
  r1: '-',
  bz1: '+',
  ac: '-',
  p1: '-',
}

export interface Order {
  ask: [string, string]
  want: Mix
  plants: Plant[]
  mother?: number // the order says which plant carries the ear
  father?: number // or whose pollen to use
  story: string // short name of the history card
  history: string[][] // pages of lines of at most 25 characters
}

function gametes(plant: Plant): Gamete[] {
  let all: Gamete[] = [{}]
  for (const [gene, pair] of Object.entries(plant) as [Gene, string][])
    all = all.flatMap(g =>
      [0, 1].map(i => ({ ...g, [gene]: pair[i] as Allele })),
    )
  return all
}

/** What one kernel looks like. */
function kernel(mother: Plant, egg: Gamete, pollen: Gamete): Kind {
  const has = (gene: Gene, a: Allele) => egg[gene] === a || pollen[gene] === a
  const recessive = (gene: Gene) => gene in mother && !has(gene, '+')

  let color: 'purple' | 'yellow' | 'mottled' | 'bronze' | 'spotted' = 'yellow'
  if (mother.c1) color = has('c1', '+') ? 'purple' : 'yellow'
  // r1 is imprinted: solid from the mother, mottled from the father
  if (mother.r1)
    color = egg.r1 === '+' ? 'purple' : pollen.r1 === '+' ? 'mottled' : 'yellow'
  // Ac lets Ds jump back out of bz1-m, cell by cell: spots
  if (mother.bz1)
    color = has('bz1', '+')
      ? 'purple'
      : has('bz1', 'm') && has('ac', '+')
        ? 'spotted'
        : 'bronze'

  if (mother.p1) return mother.p1.includes('+') ? 'red' : 'yellow'
  if (recessive('sh2')) return 'super'
  if (recessive('su1')) return color === 'purple' ? 'purpleSweet' : 'sweet'
  return color
}

/** Expected share of each kind of kernel from a cross. */
export function cross(mother: Plant, father: Plant): Mix {
  const mix: Mix = {}
  const eggs = gametes(mother)
  const sperm = gametes(father)
  for (const e of eggs)
    for (const s of sperm) {
      const k = kernel(mother, e, s)
      mix[k] = (mix[k] ?? 0) + 1 / (eggs.length * sperm.length)
    }
  return mix
}

/** An actual ear: each kernel is its own roll of the dice. */
export function harvest(
  mother: Plant,
  father: Plant,
  stray: number,
  count: number,
  random: () => number = Math.random,
): Kind[] {
  const pick = (list: Gamete[]) => list[Math.floor(random() * list.length)]
  const eggs = gametes(mother)
  const sperm = gametes(father)
  return Array.from({ length: count }, () =>
    kernel(mother, pick(eggs), random() < stray ? STRAY : pick(sperm)),
  )
}

export function filled(order: Order, mother: number, father: number) {
  if (order.mother !== undefined && mother !== order.mother) return false
  if (order.father !== undefined && father !== order.father) return false
  const got = cross(order.plants[mother], order.plants[father])
  return KINDS.every(k => Math.abs((got[k] ?? 0) - (order.want[k] ?? 0)) < 1e-9)
}

/** Share of stray pollen from how far outside the green zone a tap landed. */
export const strayFrom = (miss: number) =>
  Math.min(0.3, Math.max(0, miss) * 0.8)

export const ORDERS: Order[] = [
  {
    ask: ['3 PURPLE TO', '1 YELLOW'],
    want: { purple: 0.75, yellow: 0.25 },
    plants: [{ c1: '++' }, { c1: '+-' }, { c1: '--' }],
    story: 'C1',
    history: [
      [
        'C1: COLORED ALEURONE1',
        'CHROMOSOME 9',
        '',
        'CLONED IN 1986 BY TWO',
        'GROUPS AT ONCE, BOTH BY',
        'TRANSPOSON TAGGING.',
        '',
        'CONE, BURR AND BURR:',
        'AN SPM IN C1-M5.',
        'PAZ-ARES, WIENAND,',
        'PETERSON, SAEDLER:',
        'EN1 IN C-M668655.',
      ],
      [
        'WHAT IT MAKES',
        '',
        'PAZ-ARES ET AL. (1987)',
        'SEQUENCED IT: A 273 AMINO',
        'ACID PROTEIN WHOSE BASIC',
        'DOMAIN IS 40% HOMOLOGOUS',
        'TO ANIMAL MYB PROTO-',
        'ONCOGENE PRODUCTS.',
        '',
        'GROTEWOLD ET AL. (1994):',
        'C1 ACTIVATES A1 AND BZ1',
        'WITH AN R OR B BHLH',
        'PARTNER.',
      ],
      [
        'FROM THE LAB',
        '',
        'DUSTIN WORKED IN DR.',
        'KAREN CONE’S LAB IN THE',
        'SUMMER OF 2008.',
        '',
        'KAREN CONE WAS FIRST',
        'AUTHOR OF THE 1986 C1',
        'PAPER IN PNAS.',
      ],
    ],
  },
  {
    ask: ['ALL PURPLE, FROM', 'A YELLOW MOTHER'],
    want: { purple: 1 },
    plants: [{ c1: '--' }, { c1: '++' }, { c1: '+-' }],
    mother: 0,
    story: 'XENIA',
    history: [
      [
        'XENIA',
        '',
        'THE TERM WAS COINED BY',
        'WILHELM FOCKE IN 1881 FOR',
        'THE EFFECT OF POLLEN ON',
        'THE ENDOSPERM AND EMBRYO',
        'OF THE MATERNAL PLANT.',
        '',
        'CORRENS REPORTED XENIA',
        'IN MAIZE IN 1899.',
      ],
      [
        'IN THIS GAME',
        '',
        'THE ENDOSPERM HAS TWO',
        'MATERNAL GENOMES AND',
        'ONE PATERNAL.',
        '',
        'ONE C1 FROM THE FATHER',
        'IS ENOUGH TO COLOR THE',
        'ALEURONE.',
      ],
    ],
  },
  {
    ask: ['SOME SWEET CORN:', '1 IN 4 WRINKLED'],
    want: { yellow: 0.75, sweet: 0.25 },
    plants: [{ su1: '++' }, { su1: '+-' }, { su1: '--' }],
    story: 'SU1',
    history: [
      [
        'SU1: SUGARY1',
        'CHROMOSOME 4',
        '',
        'THE FIRST SU1 MUTATION',
        'WAS DESCRIBED BY CORRENS',
        'IN 1901. IT IS NOW',
        'CALLED SU1-REF.',
        '',
        'KERNELS HAVE MORE',
        'SUCROSE, LESS AMYLO-',
        'PECTIN AND ACCUMULATE',
        'PHYTOGLYCOGEN.',
      ],
      [
        'CLONED IN 1995',
        '',
        'JAMES, ROBERTSON AND',
        'MYERS CLONED IT BY',
        'TAGGING WITH MUTATOR:',
        'SU1-R4582::MU1.',
        '',
        'SU1 CODES FOR AN',
        'ISOAMYLASE-TYPE STARCH',
        'DEBRANCHING ENZYME',
        '(DINGES ET AL., 2001).',
      ],
    ],
  },
  {
    ask: ['FOUR KINDS,', '9 : 3 : 3 : 1'],
    want: {
      purple: 9 / 16,
      purpleSweet: 3 / 16,
      yellow: 3 / 16,
      sweet: 1 / 16,
    },
    plants: [
      { c1: '+-', su1: '+-' },
      { c1: '++', su1: '--' },
      { c1: '--', su1: '++' },
      { c1: '--', su1: '--' },
    ],
    story: 'TWO GENES',
    history: [
      [
        'TWO GENES AT ONCE',
        '',
        'C1 IS ON CHROMOSOME 9',
        'AND SU1 IS ON 4, SO',
        'THEY SORT ON THEIR OWN.',
        '',
        'MENDEL REPORTED THE',
        '9 : 3 : 3 : 1 RATIO FOR',
        'TWO GENES IN PEAS IN',
        '1866.',
      ],
    ],
  },
  {
    ask: ['STARCHY, FROM TWO', 'SWEET PARENTS'],
    want: { yellow: 1 },
    plants: [
      { su1: '--', sh2: '++' },
      { su1: '++', sh2: '--' },
      { su1: '--', sh2: '+-' },
    ],
    story: 'SH2',
    history: [
      [
        'SH2: SHRUNKEN2',
        'CHROMOSOME 3',
        '',
        'LAUGHNAN (1953) STUDIED',
        'THE EFFECT OF SH2 ON',
        'CARBOHYDRATE RESERVES',
        'IN MATURE ENDOSPERM.',
        '',
        'AT ILLINOIS HE FOUND',
        'SH2 KERNELS STORE LESS',
        'STARCH AND MUCH MORE',
        'SUGAR.',
      ],
      [
        'FROM LAB TO FIELD',
        '',
        'IN 1961 HIS SUPERSWEET',
        'HYBRID, ILLINI CHIEF,',
        'WAS RELEASED THROUGH',
        'ILLINOIS FOUNDATION',
        'SEEDS.',
        '',
        'CLONED IN 1990: BHAVE',
        'ET AL. USED A TRANSPOSON-',
        'INDUCED ALLELE. THE',
        'SEQUENCE RESEMBLED ADP-',
        'GLUCOSE PYROPHOSPHORYLASE',
      ],
      [
        'WHY THE CROSS WORKS',
        '',
        'THE PARENTS ARE SWEET',
        'FOR DIFFERENT REASONS.',
        'EACH ONE SUPPLIES THE',
        'WORKING GENE THE OTHER',
        'LACKS, SO THE KERNELS',
        'ARE STARCHY.',
      ],
    ],
  },
  {
    ask: ['EVERY KERNEL', 'MOTTLED'],
    want: { mottled: 1 },
    plants: [{ r1: '++' }, { r1: '--' }, { r1: '+-' }],
    story: 'R1',
    history: [
      [
        'R1: RED1',
        '',
        'IN 1970 KERMICLE SHOWED',
        'THAT R-MOTTLED ALEURONE',
        'DEPENDS ON THE MODE OF',
        'SEXUAL TRANSMISSION:',
        'SOLID COLOR FROM THE',
        'MOTHER, MOTTLED FROM',
        'THE FATHER.',
      ],
      [
        'LATER WORK',
        '',
        'THE MDR1 MUTANT WAS',
        'FIRST FOUND BECAUSE IT',
        'DISRUPTS R1 EXPRESSION.',
        '',
        'GENT ET AL. (2022): MDR1',
        'ENCODES A DNA',
        'GLYCOSYLASE THAT',
        'DEMETHYLATES DNA.',
        '',
        'THE GAME’S R1 IS A',
        'MOTTLING ALLELE.',
      ],
    ],
  },
  {
    ask: ['3 PURPLE TO', '1 BRONZE'],
    want: { purple: 0.75, bronze: 0.25 },
    plants: [{ bz1: '++' }, { bz1: '+-' }, { bz1: '--' }],
    story: 'BZ1',
    history: [
      [
        'BZ1: BRONZE1',
        '',
        'DOONER AND NELSON (1977):',
        'BZ DIRECTS SYNTHESIS OF',
        'UDPGLUCOSE:FLAVONOID',
        'GLUCOSYLTRANSFERASE',
        '(UFGT) IN ENDOSPERM.',
        '',
        'THEY STUDIED MUTANTS',
        'MADE BY DS MOVING INTO',
        'BZ.',
      ],
      [
        'CLONED IN 1984',
        '',
        'FEDOROFF, FURTEK AND',
        'NELSON FOUND BZ USING',
        'THE CLONED AC ELEMENT',
        'AS A PROBE.',
        '',
        'THEY NOTED THE METHOD',
        'SHOULD WORK FOR OTHER',
        'LOCI WITH AC INSERTIONS.',
      ],
    ],
  },
  {
    ask: ['SPOTS, FROM TWO', 'BRONZE PARENTS'],
    want: { spotted: 1 },
    plants: [
      { bz1: 'mm', ac: '--' },
      { bz1: '--', ac: '++' },
      { bz1: '++', ac: '--' },
    ],
    story: 'AC / DS',
    history: [
      [
        'AC AND DS',
        '',
        'MCCLINTOCK’S 1950 PNAS',
        'PAPER IS "THE ORIGIN AND',
        'BEHAVIOR OF MUTABLE',
        'LOCI IN MAIZE."',
        '',
        'DS WAS A SITE OF CHROMO-',
        'SOME BREAKAGE ON 9 THAT',
        'ACTS ONLY WITH AC.',
      ],
      [
        'NOBEL PRIZE, 1983',
        '',
        '"FOR HER DISCOVERY OF',
        'MOBILE GENETIC',
        'ELEMENTS."',
        '',
        'DS ELEMENTS ARE AC',
        'ELEMENTS WITH DELETIONS.',
        '',
        'IN THE KERNEL, SPOTS ARE',
        'CELLS WHERE DS LEFT BZ,',
        'RESTORING PIGMENT.',
      ],
    ],
  },
  {
    ask: ['A YELLOW EAR, WITH', 'PLANT 1’S POLLEN'],
    want: { yellow: 1 },
    plants: [{ p1: '++' }, { p1: '--' }, { p1: '+-' }],
    father: 0,
    story: 'P1',
    history: [
      [
        'P1: PERICARP COLOR1',
        '',
        'EMERSON DESCRIBED THE',
        'VARIEGATED ALLELE P1-VV',
        'IN 1914. IN 1917 HE',
        'SHOWED THAT A RED SECTOR',
        'PASSES TO PROGENY IN',
        'PROPORTION TO ITS AREA.',
      ],
      [
        'WHY POLLEN CAN’T HELP',
        '',
        'THE PERICARP COMES FROM',
        'THE MOTHER’S OVARY WALL.',
        'SO PLANT 1’S POLLEN',
        'CAN’T MAKE A RED EAR.',
      ],
      [
        'CLONED IN 1989',
        '',
        'LECHELT ET AL. USED AC',
        'AS A TAG IN P1-VV.',
        '',
        'GROTEWOLD ET AL. (1994):',
        'P1 ENCODES A MYB',
        'HOMOLOG THAT ACTIVATES',
        'A1 BUT NOT BZ1.',
        '',
        'ITS MYB DOMAIN IS 70%',
        'LIKE C1’S (1991).',
      ],
    ],
  },
]
