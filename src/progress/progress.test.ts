import { EMPTY_PROGRESS, parseProgress, toggleDone } from './progress';

describe('прогрес', () => {
  it('додає тему, а повторне натискання її прибирає', () => {
    const once = toggleDone(EMPTY_PROGRESS, 'sharding');
    expect(once.done).toEqual(['sharding']);
    expect(toggleDone(once, 'sharding').done).toEqual([]);
  });

  it('читає збережене', () => {
    expect(parseProgress('{"done":["dns"],"last":"dns"}')).toEqual({ done: ['dns'], last: 'dns' });
  });

  it.each([null, 'не json', '5', 'null', '{"done":"dns","last":7}'])('починає з нуля, якщо сховище зіпсоване: %s', (raw) => {
    expect(parseProgress(raw)).toEqual(EMPTY_PROGRESS);
  });
});
