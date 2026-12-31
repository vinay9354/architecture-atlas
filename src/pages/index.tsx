import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import styles from './index.module.css';

const PLACES = [
  ['/learn/', 'Learn', 'Lessons in 12 areas, from computer basics to AI platforms.'],
  ['/visuals/', 'Visualize', 'Change a number or break a server, and watch what happens.'],
  ['/practice/', 'Practice', 'Labs that run on your own computer, design exercises and quizzes.'],
  ['/case-studies/', 'Case studies', 'Complete designs, with the options that were turned down and why.'],
  ['/paths/', 'Paths', 'A recommended order for beginners, for cloud engineers and for AI architects.'],
  ['/glossary/', 'Glossary', 'One short definition for every term.'],
] as const;

export default function Home() {
  return (
    <Layout description="An open-source, visual way to learn technology architecture.">
      <main className={styles.main}>
        <h1>Learn architecture by seeing it work</h1>
        <p className={styles.lead}>
          Architecture Atlas explains how real systems are built, and why. Follow a request step by step, change
          something, break it, and see what happens.
        </p>
        <p className={styles.starts}>
          <Link className={styles.start} to="/paths/#beginner-to-solutions-architect">
            Start the beginner path
          </Link>
          <Link to="/learn/distributed-systems/consensus-with-raft/">Try a lesson: consensus with Raft</Link>
        </p>
        <h2>Where to go</h2>
        <ul className={styles.links}>
          {PLACES.map(([to, name, text]) => (
            <li key={to}>
              <Link to={to}>{name}</Link>
              <br />
              {text}
            </li>
          ))}
        </ul>
        <h2>How far you can trust it</h2>
        <p>
          The lessons were drafted with AI help and cite their sources. Each one says whether a person has reviewed it.
          Most have not been reviewed yet, so check the sources before you rely on a detail.
        </p>
      </main>
    </Layout>
  );
}
