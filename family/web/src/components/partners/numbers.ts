// The facts about stroke and neglect that /partners and the one-page PDF quote, each with the source it was read in. Both take
// them from here, so the paper and the page can't disagree. Each source was opened and read on 23 or 24 December 2026.
export interface Source { /** Who, and when. */ name: string; /** What kind of source it is, so a reader can weigh it; and the same in a few words, for paper. */ kind: string; short?: string; href: string }

export const SOURCES = {
  common: { name: "Esposito and others, 2021", kind: "A review of 41 studies with 6,324 people: 38% and 18%.", short: "41 studies, 6,324 people", href: "https://www.em-consulte.com/article/1475546/prevalence-of-spatial-neglect-post-stroke-a-system" },
  home: { name: "Chen and others, 2015", kind: "108 people in one rehabilitation hospital. The two groups weren’t matched for how bad the stroke was.", short: "108 people, one hospital, groups not matched", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4519421" },
  india: { name: "INSPIRE, 2023", kind: "A study of 10,329 people, from 2009 to 2013.", short: "10,329 people, from 2009 to 2013", href: "https://pubmed.ncbi.nlm.nih.gov/37114983/" },
  world: { name: "World Stroke Organization, 2025", kind: "Its Global Stroke Fact Sheet.", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11786524/" },
  survey: { name: "Checketts and others, 2020", kind: "A survey of 454 clinicians in 33 countries.", href: "https://researchexperts.utmb.edu/en/publications/current-clinical-practice-in-the-screening-and-diagnosis-of-spati/" },
  cochrane: { name: "Cochrane review, 2021", kind: "65 trials with 1,951 people.", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC8247630/" },
  scanning: { name: "Clinical Pathways in Stroke Rehabilitation, 2021", kind: "A chapter with practice recommendations.", href: "https://www.ncbi.nlm.nih.gov/books/NBK585577/" },
  prism: { name: "Barrett, 2021", kind: "A review for neurologists.", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC9421660" },
  negami: { name: "Negami, 2023", kind: "A trial with 20 people in three rehabilitation hospitals.", href: "https://homepage.uni-tuebingen.de/karnath/pdfs_Pub/Stammler%20et%20al_Arch%20Phys%20Med%20Rehabil_2023.pdf" },
  virtual: { name: "Liang and others, 2026", kind: "A review of five trials with 129 people.", href: "https://pmc.ncbi.nlm.nih.gov/articles/PMC13881542" },
  eyesearch: { name: "University College London", kind: "Its own page about Eye-Search.", href: "https://www.ucl.ac.uk/research-innovation/case-studies/2014/dec/improving-reading-and-visual-search-stroke-patients" },
  sixteen: { name: "University College London, the study of Eye-Search", kind: "16 people with neglect alone, and 42 who had lost sight as well. Those 42 did get quicker.", href: "https://discovery.ucl.ac.uk/id/eprint/10096925/1/The%20clinical%20effectiveness%20of%20Eye%20Search%20therapy%20for%20patients%20with%20hemianopia%20neglect%20or%20hemianopia%20and%20neglect.pdf" },
  rossit: { name: "Rossit and others, 2017", kind: "A trial with 20 people.", href: "https://research-portal.uea.ac.uk/en/publications/efficacy-of-home-based-visuomotor-feedback-training-in-stroke-pat/" },
} as const satisfies Record<string, Source>;

/** The size of the problem. The first one is drawn as ten plates; the rest are a table. */
export const COMMON = { of: 10, right: 4, left: 2 };
export const NUMBERS: { n: string; what: string; source: Source }[] = [
  { n: "65 in 100", what: "people with neglect went home from one rehabilitation hospital. Without neglect, 94 in 100 did. And those with neglect stayed ten days longer.", source: SOURCES.home },
  { n: "8 in 100", what: "people got occupational therapy after a stroke, in 62 centres across India. It’s the therapy for everyday things, such as eating and dressing. 76 in 100 got physiotherapy.", source: SOURCES.india },
  { n: "12 million", what: "new strokes each year around the world, or just under.", source: SOURCES.world },
];
