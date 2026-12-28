/**
 * Дві маленькі мови для схем у Markdown.
 *
 * flow:  Клієнт -> Кеш -[промах]-> База
 * seq:   Клієнт -> Сервер: запит        (-x означає, що повідомлення загубилось)
 */
export type FlowStep = { label?: string; node: string };
export type FlowRow = { start: string; steps: FlowStep[] };

export function parseFlow(source: string): FlowRow[] {
  return source.trim().split('\n').map((line) => {
    const [start = '', ...rest] = line.split(/ -(?:\[(.*?)\]-)?> /);
    const steps: FlowStep[] = [];
    for (let i = 0; i < rest.length; i += 2) steps.push({ label: rest[i], node: rest[i + 1] ?? '' });
    return { start, steps };
  });
}

export type Message = { from: string; to: string; text: string; lost: boolean };

export function parseSequence(source: string): Message[] {
  return source.trim().split('\n').map((line) => {
    const match = /^(.+?) -(>|x) (.+?): (.+)$/.exec(line);
    if (!match) throw new Error(`Не вдалося розібрати рядок схеми: «${line}»`);
    const [, from = '', arrow, to = '', text = ''] = match;
    return { from, to, text, lost: arrow === 'x' };
  });
}

const FIRST_ROW_Y = 66;
const ROW_HEIGHT = 42;
const TEXT_CHAR = 7.1;
const NAME_CHAR = 8.6;
const MIN_GAP = 110;
const SELF_LOOP = 34;

export type Participant = { name: string; x: number; width: number };
export type PlacedMessage = Message & { y: number; x1: number; x2: number };
export type SequenceLayout = { width: number; height: number; participants: Participant[]; messages: PlacedMessage[] };

/** Розставляє учасників так, щоб кожен підпис умістився між своїми лініями. */
export function layoutSequence(messages: Message[]): SequenceLayout {
  const names = [...new Set(messages.flatMap(({ from, to }) => [from, to]))];
  const column = new Map(names.map((name, index) => [name, index]));
  const columnOf = (name: string) => column.get(name) ?? 0;
  const halfName = (name = '') => Math.max(60, (name.length * NAME_CHAR + 22) / 2 + 4);
  const gaps = names.slice(1).map((name, i) => Math.max(MIN_GAP, halfName(names[i]) + halfName(name) - 100, ((names[i]?.length ?? 0) + name.length) * 4.3 + 26));
  let tail = 0;

  const span = ({ from, to }: Message) => Math.abs(columnOf(from) - columnOf(to));
  for (const message of messages.toSorted((a, b) => span(a) - span(b))) {
    const [left = 0, right = 0] = [columnOf(message.from), columnOf(message.to)].sort((a, b) => a - b);
    const needed = message.text.length * TEXT_CHAR + 30;
    if (left === right) {
      if (left < gaps.length) gaps[left] = Math.max(gaps[left] ?? 0, needed + SELF_LOOP);
      else tail = Math.max(tail, needed + SELF_LOOP);
      continue;
    }
    const available = gaps.slice(left, right).reduce((sum, gap) => sum + gap, 0);
    if (available < needed) {
      const extra = (needed - available) / (right - left);
      for (let i = left; i < right; i++) gaps[i] = (gaps[i] ?? 0) + extra;
    }
  }

  const xs = gaps.reduce((acc, gap) => [...acc, (acc.at(-1) ?? 0) + gap], [halfName(names[0])]);
  const xOf = (name: string) => Math.round(xs[columnOf(name)] ?? 0);
  return {
    width: Math.round((xs.at(-1) ?? 0) + Math.max(halfName(names.at(-1)), tail)),
    height: FIRST_ROW_Y + messages.length * ROW_HEIGHT + 6,
    participants: names.map((name) => ({ name, x: xOf(name), width: Math.round(name.length * NAME_CHAR + 22) })),
    messages: messages.map((message, i) => ({ ...message, y: FIRST_ROW_Y + i * ROW_HEIGHT, x1: xOf(message.from), x2: xOf(message.to) })),
  };
}
