// The works catalogue: what is not language. Titles, descriptions and translated topics live in the dictionaries
// under `works.items.<id>`. The order is the catalogue order ("No. 1" first).
import type { Dict } from './i18n';

export type WorkId = keyof Dict['works']['items'];

export interface Work {
  readonly id: WorkId;
  readonly year: number;
  /** Set while the work is still going: shown as "2026 — now". */
  readonly ongoing?: boolean;
  readonly url: string;
  /** Tool names, shown before the work's translated topics. */
  readonly tags: readonly string[];
}

export const works: readonly Work[] = [
  {
    id: 'minillm',
    year: 2026,
    ongoing: true,
    url: 'https://github.com/Andyy58/mini-llm',
    tags: ['Python', 'PyTorch'],
  },
  {
    id: 'compass',
    year: 2026,
    ongoing: true,
    url: 'https://github.com/Andyy58/compass',
    tags: ['Go', 'SQLite', 'MCP', 'go/types'],
  },
  {
    id: 'asl',
    year: 2026,
    ongoing: true,
    url: 'https://github.com/Andyy58/ASL-translator',
    tags: ['Python', 'PyTorch', 'OpenCV', 'MediaPipe', 'CUDA'],
  },
  {
    id: 'opus',
    year: 2026,
    ongoing: true,
    url: 'https://github.com/Andyy58/opus',
    tags: ['Astro', 'TypeScript', 'Web Audio', 'Canvas'],
  },
  { id: 'rolefill', year: 2026, url: 'https://github.com/Andyy58/rolefill', tags: ['TypeScript'] },
  { id: 'signl', year: 2022, url: 'https://github.com/Andyy58/SiGnL', tags: ['Python', 'TensorFlow', 'OpenCV'] },
  { id: 'snakeai', year: 2023, url: 'https://github.com/Andyy58/snakeAI', tags: ['Python', 'PyTorch', 'Pygame'] },
];
