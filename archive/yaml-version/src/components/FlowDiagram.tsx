import { parseFlow } from '@/content/diagram';
import styles from './FlowDiagram.module.scss';

// Схеми статичні: рядки й кроки ніколи не міняються місцями, тож індекс — стабільний ключ
export const FlowDiagram = ({ source }: { source: string }) => (
  <div className={styles.flow}>
    {parseFlow(source).map(({ start, steps }, row) => (
      <div key={row} className={styles.row}>
        <span className={styles.node}>{start}</span>
        {steps.map(({ label, node }, step) => (
          <span key={step} className={styles.step}>
            <span className={styles.arrow}>
              {label}
              <span className={styles.line} role="img" aria-label="далі" />
            </span>
            <span className={styles.node}>{node}</span>
          </span>
        ))}
      </div>
    ))}
  </div>
);
