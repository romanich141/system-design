import { getBook } from '@/content/book';
import { buildSearchIndex } from '@/content/search';

export const dynamic = 'force-static';

export const GET = async () => Response.json(buildSearchIndex(await getBook()));
