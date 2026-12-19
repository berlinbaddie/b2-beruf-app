import type { ArticleType } from '../types';

export function getArticleStyles(article?: ArticleType): {
  pill: string;
  text: string;
  border: string;
  label: string;
} {
  switch (article) {
    case 'der':
      return {
        pill: 'bg-blue-100 text-blue-800 border-blue-300',
        text: 'text-blue-700',
        border: 'border-blue-300',
        label: 'der',
      };
    case 'die':
    case 'die (Pl.)':
      return {
        pill: 'bg-rose-100 text-rose-800 border-rose-300',
        text: 'text-rose-700',
        border: 'border-rose-300',
        label: article,
      };
    case 'das':
      return {
        pill: 'bg-emerald-100 text-emerald-800 border-emerald-300',
        text: 'text-emerald-700',
        border: 'border-emerald-300',
        label: 'das',
      };
    default:
      return {
        pill: 'bg-slate-100 text-slate-700 border-slate-200',
        text: 'text-slate-900',
        border: 'border-slate-200',
        label: '',
      };
  }
}

interface ArticleWordProps {
  article?: ArticleType;
  word: string;
  size?: 'sm' | 'md' | 'lg';
}

export function ArticleWord({ article, word, size = 'md' }: ArticleWordProps) {
  const styles = getArticleStyles(article);

  const sizeClasses =
    size === 'lg'
      ? {
          wrap: 'text-3xl sm:text-4xl font-extrabold tracking-tight',
          art: 'px-3 py-1 rounded-xl text-2xl sm:text-3xl font-extrabold border mr-2.5 inline-block',
        }
      : size === 'sm'
        ? {
            wrap: 'text-base font-bold',
            art: 'px-1.5 py-0.5 rounded-md text-xs font-bold border mr-1.5 inline-block align-middle',
          }
        : {
            wrap: 'text-lg sm:text-xl font-bold',
            art: 'px-2 py-0.5 rounded-lg text-sm font-bold border mr-2 inline-block align-middle',
          };

  return (
    <span className={`${sizeClasses.wrap} text-slate-900 leading-snug`}>
      {article && (
        <span className={`${sizeClasses.art} ${styles.pill}`}>
          {styles.label}
        </span>
      )}
      <span className={article ? styles.text : 'text-slate-900'}>{word}</span>
    </span>
  );
}
