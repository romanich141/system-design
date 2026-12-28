import type { Element, Root, RootContent } from 'hast';

const LONG_CELL = 22;

const elements = (node: Element | Root, tagName: string): Element[] =>
  (node.children as RootContent[]).flatMap((child) =>
    child.type !== 'element' ? [] : child.tagName === tagName ? [child] : elements(child, tagName),
  );

const textOf = (node: RootContent): string =>
  node.type === 'text' ? node.value : node.type === 'element' ? node.children.map((child) => textOf(child as RootContent)).join('') : '';

/** Додає клітинкам data-label, щоб на телефоні таблиця з довгим текстом складалась у картки. */
export function rehypeResponsiveTables() {
  return (tree: Root) => {
    for (const table of elements(tree, 'table')) {
      const labels = elements(table, 'th').map(textOf);
      const cells = elements(table, 'td');
      const hasLongText = cells.some((cell) => textOf(cell).length > LONG_CELL);
      const isMatrix = cells.some((cell) => textOf(cell) === '✓');
      if (hasLongText && !isMatrix) table.properties.className = ['stacked'];
      for (const row of elements(table, 'tr')) {
        elements(row, 'td').forEach((cell, i) => {
          cell.properties.dataLabel = labels[i];
        });
      }
    }
  };
}
