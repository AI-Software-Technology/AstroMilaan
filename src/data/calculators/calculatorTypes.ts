export interface CalculatorInterpretationItem {
  title: string;
  description: string;
}

export interface CalculatorFaqItem {
  question: string;
  answer: string;
}

export interface CalculatorPageMeta {
  slug: string;
  name: string;
  h1: string;
  seoTitle: string;
  seoDescription: string;
  categoryLabel: string;
  methodologyLabel: string;
  heroImage: string;
  heroAlt: string;
  subtitle: string;
  introShort: string;
  introExpanded: string;
  aboutTitle: string;
  aboutParagraphs: string[];
  howItWorksTitle: string;
  howItWorksParagraphs: string[];
  interpretationTitle: string;
  interpretationItems: CalculatorInterpretationItem[];
  howToUseSteps: string[];
  benefitsTitle: string;
  benefitsList: string[];
  limitationsNote: string;
  relatedSlugs: string[];
  faqs: CalculatorFaqItem[];
}
