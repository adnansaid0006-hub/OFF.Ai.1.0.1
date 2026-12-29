import type {FontCategory} from './types';

export interface FontOption {
  id: string;
  label: string;
  family: string;
  category: FontCategory;
  sample: string;
}

export const FONT_CATEGORIES: FontCategory[] = ['Modern', 'Handwriting', 'Classic', 'Mono', 'Urdu'];

export const FONTS: FontOption[] = [
  // Modern (12)
  {
    id: 'plus-jakarta-sans',
    label: 'Plus Jakarta Sans',
    family: '"Plus Jakarta Sans", system-ui, sans-serif',
    category: 'Modern',
    sample: 'Clean modern AI clarity.',
  },
  {
    id: 'candara',
    label: 'Candara',
    family: 'Candara, "Optima", "Segoe UI", sans-serif',
    category: 'Modern',
    sample: 'Warm humanist elegance.',
  },
  {
    id: 'inter',
    label: 'Inter',
    family: '"Inter", system-ui, sans-serif',
    category: 'Modern',
    sample: 'Crisp digital precision.',
  },
  {
    id: 'poppins',
    label: 'Poppins',
    family: '"Poppins", system-ui, sans-serif',
    category: 'Modern',
    sample: 'Geometric & friendly.',
  },
  {
    id: 'roboto',
    label: 'Roboto',
    family: '"Roboto", system-ui, sans-serif',
    category: 'Modern',
    sample: 'Balanced everyday reading.',
  },
  {
    id: 'open-sans',
    label: 'Open Sans',
    family: '"Open Sans", system-ui, sans-serif',
    category: 'Modern',
    sample: 'Open neutral comfort.',
  },
  {
    id: 'montserrat',
    label: 'Montserrat',
    family: '"Montserrat", system-ui, sans-serif',
    category: 'Modern',
    sample: 'Bold urban geometry.',
  },
  {
    id: 'lato',
    label: 'Lato',
    family: '"Lato", system-ui, sans-serif',
    category: 'Modern',
    sample: 'Calm refined warmth.',
  },
  {
    id: 'nunito',
    label: 'Nunito',
    family: '"Nunito", system-ui, sans-serif',
    category: 'Modern',
    sample: 'Soft rounded friendliness.',
  },
  {
    id: 'raleway',
    label: 'Raleway',
    family: '"Raleway", system-ui, sans-serif',
    category: 'Modern',
    sample: 'Light expressive grace.',
  },
  {
    id: 'ubuntu',
    label: 'Ubuntu',
    family: '"Ubuntu", system-ui, sans-serif',
    category: 'Modern',
    sample: 'Technical humanist edge.',
  },
  {
    id: 'quicksand',
    label: 'Quicksand',
    family: '"Quicksand", system-ui, sans-serif',
    category: 'Modern',
    sample: 'Breezy circular lines.',
  },

  // Handwriting (6)
  {
    id: 'lucida-handwriting',
    label: 'Lucida Handwriting',
    family: '"Lucida Handwriting", "Apple Chancery", "Caveat", cursive',
    category: 'Handwriting',
    sample: 'Personal inked signature.',
  },
  {
    id: 'dancing-script',
    label: 'Dancing Script',
    family: '"Dancing Script", cursive',
    category: 'Handwriting',
    sample: 'Flowing creative notes.',
  },
  {
    id: 'pacifico',
    label: 'Pacifico',
    family: '"Pacifico", cursive',
    category: 'Handwriting',
    sample: 'Relaxed brush lettering.',
  },
  {
    id: 'caveat',
    label: 'Caveat',
    family: '"Caveat", cursive',
    category: 'Handwriting',
    sample: 'Quick notebook thoughts.',
  },
  {
    id: 'great-vibes',
    label: 'Great Vibes',
    family: '"Great Vibes", cursive',
    category: 'Handwriting',
    sample: 'Formal invitation script.',
  },
  {
    id: 'comic-neue',
    label: 'Comic Neue',
    family: '"Comic Neue", cursive',
    category: 'Handwriting',
    sample: 'Playful casual clarity.',
  },

  // Classic (7)
  {
    id: 'times-new-roman',
    label: 'Times New Roman',
    family: '"Times New Roman", Times, Georgia, serif',
    category: 'Classic',
    sample: 'Timeless formal authority.',
  },
  {
    id: 'georgia',
    label: 'Georgia',
    family: 'Georgia, serif',
    category: 'Classic',
    sample: 'Editorial serif comfort.',
  },
  {
    id: 'garamond',
    label: 'Garamond',
    family: 'Garamond, "EB Garamond", Georgia, serif',
    category: 'Classic',
    sample: 'Classical book elegance.',
  },
  {
    id: 'palatino',
    label: 'Palatino Linotype',
    family: '"Palatino Linotype", "Book Antiqua", Palatino, serif',
    category: 'Classic',
    sample: 'Academic manuscript feel.',
  },
  {
    id: 'merriweather',
    label: 'Merriweather',
    family: '"Merriweather", Georgia, serif',
    category: 'Classic',
    sample: 'Strong screen readability.',
  },
  {
    id: 'playfair-display',
    label: 'Playfair Display',
    family: '"Playfair Display", Georgia, serif',
    category: 'Classic',
    sample: 'High-contrast editorial poise.',
  },
  {
    id: 'lora',
    label: 'Lora',
    family: '"Lora", Georgia, serif',
    category: 'Classic',
    sample: 'Contemporary prose rhythm.',
  },

  // Mono (2)
  {
    id: 'jetbrains-mono',
    label: 'JetBrains Mono',
    family: '"JetBrains Mono", ui-monospace, monospace',
    category: 'Mono',
    sample: 'const offAi = "ready";',
  },
  {
    id: 'courier-new',
    label: 'Courier New',
    family: '"Courier New", Courier, monospace',
    category: 'Mono',
    sample: 'Classic typewriter grid.',
  },

  // Urdu (1)
  {
    id: 'noto-nastaliq-urdu',
    label: 'Noto Nastaliq Urdu',
    family: '"Noto Nastaliq Urdu", serif',
    category: 'Urdu',
    sample: 'خوش آمدید — آف اے آئی',
  },
];

export function applyFont(fontId: string): void {
  const found = FONTS.find((f) => f.id === fontId) || FONTS[0];
  document.documentElement.style.setProperty('--app-font-family', found.family);
}
