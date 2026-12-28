import type { Question } from '@/content/schema';
import { Markdown } from './Markdown';
import styles from './Questions.module.scss';

export const Questions = ({ title, questions }: { title: string; questions: Question[] }) =>
  questions.length > 0 && (
    <section className={styles.questions}>
      <h2>{title}</h2>
      {questions.map(({ question, answer }) => (
        <details key={question}>
          <summary>
            <Markdown inline>{question}</Markdown>
          </summary>
          <Markdown>{answer}</Markdown>
        </details>
      ))}
    </section>
  );
