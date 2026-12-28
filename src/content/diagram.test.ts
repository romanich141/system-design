import { layoutSequence, parseFlow, parseSequence } from './diagram';

describe('схема потоку', () => {
  it('розбирає вузли й підписи на стрілках', () => {
    expect(parseFlow('Клієнт -> Кеш -[промах]-> База')).toEqual([
      { start: 'Клієнт', steps: [{ label: undefined, node: 'Кеш' }, { label: 'промах', node: 'База' }] },
    ]);
  });
});

describe('схема послідовності', () => {
  it('відрізняє доставлені повідомлення від утрачених', () => {
    expect(parseSequence('A -> B: привіт\nB -x A: відповідь: так')).toEqual([
      { from: 'A', to: 'B', text: 'привіт', lost: false },
      { from: 'B', to: 'A', text: 'відповідь: так', lost: true },
    ]);
  });

  it('повідомляє, який саме рядок зламаний', () => {
    expect(() => parseSequence('A -> B без двокрапки')).toThrow('A -> B без двокрапки');
  });

  it('розсуває учасників, щоб довгий підпис умістився', () => {
    const [short, long] = ['ок', 'дуже довгий підпис, який не вміщається в стандартну відстань'].map((text) =>
      layoutSequence([{ from: 'A', to: 'B', text, lost: false }]),
    );
    expect(long!.width).toBeGreaterThan(short!.width);
  });

  it('залишає місце праворуч для повідомлення останнього учасника самому собі', () => {
    const { width, messages } = layoutSequence(parseSequence('A -> B: крок\nB -> B: довга внутрішня робота'));
    expect(width - messages[1]!.x1).toBeGreaterThan('довга внутрішня робота'.length * 7);
  });
});
