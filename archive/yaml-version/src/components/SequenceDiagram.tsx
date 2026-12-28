import { layoutSequence, parseSequence, type PlacedMessage } from '@/content/diagram';
import styles from './SequenceDiagram.module.scss';

function SelfMessage({ y, x1, text }: PlacedMessage) {
  return (
    <>
      <path className={styles.arrow} d={`M${x1} ${y - 6}h22v16h-16`} />
      <path className={styles.head} d={`M${x1 + 1} ${y + 10}l8 -4v8z`} />
      <text className={styles.message} x={x1 + 30} y={y + 6}>
        {text}
      </text>
    </>
  );
}

function LostMessage({ y, x1, x2, text }: PlacedMessage) {
  const middle = (x1 + x2) / 2;
  return (
    <>
      <path className={styles.lost} d={`M${x1} ${y + 8}H${middle}`} />
      <path className={styles.cross} d={`M${middle - 6} ${y + 2}l12 12m0 -12l-12 12`} />
      <text className={styles.message} x={middle} y={y} textAnchor="middle">
        {text}
      </text>
    </>
  );
}

function DeliveredMessage({ y, x1, x2, text }: PlacedMessage) {
  const direction = x2 > x1 ? 1 : -1;
  return (
    <>
      <path className={styles.arrow} d={`M${x1} ${y + 8}H${x2 - direction * 7}`} />
      <path className={styles.head} d={`M${x2} ${y + 8}l${-9 * direction} -4v8z`} />
      <text className={styles.message} x={(x1 + x2) / 2} y={y} textAnchor="middle">
        {text}
      </text>
    </>
  );
}

function MessageArrow(message: PlacedMessage) {
  if (message.from === message.to) return <SelfMessage {...message} />;
  if (message.lost) return <LostMessage {...message} />;
  return <DeliveredMessage {...message} />;
}

export function SequenceDiagram({ source }: { source: string }) {
  const { width, height, participants, messages } = layoutSequence(parseSequence(source));
  const description = messages.map(({ from, to, text, lost }) => `${from} → ${to}: ${text}${lost ? ' (не дійшло)' : ''}`).join('; ');
  return (
    // tabIndex: прокрутку широкої схеми має бути видно й доступно з клавіатури
    <div className={styles.scroll} tabIndex={0} role="group" aria-label="Схема послідовності">
      <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={description}>
        {participants.map(({ name, x, width: boxWidth }) => (
          <g key={name}>
            <path className={styles.lifeline} d={`M${x} 34V${height}`} />
            <rect className={styles.box} x={x - boxWidth / 2} y={4} width={boxWidth} height={30} rx={4} />
            <text className={styles.name} x={x} y={24} textAnchor="middle">
              {name}
            </text>
          </g>
        ))}
        {messages.map((message) => (
          <MessageArrow key={message.y} {...message} />
        ))}
      </svg>
    </div>
  );
}
