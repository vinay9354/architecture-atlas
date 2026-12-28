import Link from '@docusaurus/Link';
import Layout from '@theme/Layout';
import styles from './index.module.css';

export default function Home() {
  return (
    <Layout description="An open-source, visual way to learn technology architecture.">
      <main className={styles.main}>
        <h1>Learn architecture by seeing it work</h1>
        <p className={styles.lead}>
          Architecture Atlas explains how real systems are built, and why. Follow a request step by step, change
          something, break it, and see what happens.
        </p>
        <p>
          <Link className={styles.start} to="/learn/distributed-systems/consensus-with-raft/">
            Start with consensus and Raft
          </Link>
        </p>
        <h2>This is version 2, under construction</h2>
        <p>
          It has one lesson so far. That lesson sets the standard for the rest. The first version, with the full
          curriculum, stays online until this one can replace it.
        </p>
      </main>
    </Layout>
  );
}
