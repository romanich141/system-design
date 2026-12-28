import { getLabCode } from '@/content/book';
import type { Lab } from '@/content/schema';
import { CodeBlock } from './CodeBlock';
import { Markdown } from './Markdown';
import styles from './LabSection.module.scss';

export const LabSection = async ({ lab }: { lab: Lab }) => (
  <section className={styles.lab} id="practice">
    <h2>Практика: {lab.title}</h2>
    <p>{lab.goal}</p>
    <p>
      Файл уже є в проєкті, потрібен комп’ютер із Node.js 22.13 або новішим: <code>node labs/{lab.file}</code>
    </p>
    <CodeBlock code={await getLabCode(lab.file)} language="js" />
    <h3>Що має вийти</h3>
    <CodeBlock code={lab.output} language="text" />
    <p>Числа в тебе трохи відрізнятимуться. Важливе співвідношення.</p>
    <h3>Що ти побачив</h3>
    <Markdown>{lab.explanation}</Markdown>
    <h3>Зміни й передбач</h3>
    <p>Спершу запиши, що очікуєш, і лише потім запускай.</p>
    <ul>
      {lab.experiments.map((experiment) => (
        <li key={experiment}>
          <Markdown inline>{experiment}</Markdown>
        </li>
      ))}
    </ul>
  </section>
);
