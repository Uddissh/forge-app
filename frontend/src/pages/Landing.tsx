import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Zap, GitBranch, Package, BarChart3, ShieldCheck, ArrowRight } from 'lucide-react';

const features = [
  { icon: ShieldCheck, title: 'AI Code Reviewer', desc: 'Junior submits code or a PR — AI flags critical bugs, bad practices, and safety issues before the mentor even looks. Structured severity-tagged report in seconds.', accent: 'text-danger' },
  { icon: BarChart3, title: 'Org Health Briefings', desc: 'Daily AI digest surfaces overdue tasks, inactive members, pending reviews, and at-risk projects. Real-time alerts for anything that can\'t wait until morning.', accent: 'text-primary' },
  { icon: Package, title: 'BOM Manager', desc: 'Track every component, supplier, cost, and stock status per project. Export to CSV. The one thing every hardware team needs that no generic PM tool provides.', accent: 'text-amber' },
  { icon: GitBranch, title: 'Code Version Timeline', desc: 'GitHub-linked per project. Commits, branches, releases — displayed as a clean timeline tied to your tasks. Click a commit, see which task it shipped.', accent: 'text-success' },
];

const stagger = { animate: { transition: { staggerChildren: 0.1 } } };
const fadeUp = { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0, transition: { duration: 0.5 } } };

export default function Landing() {
  return (
    <div className="min-h-screen bg-bg text-text-primary overflow-x-hidden">
      {/* Grid background */}
      <div className="fixed inset-0 bg-grid bg-grid opacity-40 pointer-events-none" />
      <div className="fixed inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent pointer-events-none" />

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-8 h-16 border-b border-white/[0.06]">
        <div className="flex items-center gap-2">
          <span className="text-2xl">⚙</span>
          <span className="font-bold text-xl tracking-tight text-gradient">FORGE</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/auth" className="btn-ghost text-sm">Sign in</Link>
          <Link to="/auth?mode=signup" className="btn-primary text-sm flex items-center gap-2">
            Get started <ArrowRight size={14} />
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 text-center px-6 pt-24 pb-20">
        <motion.div variants={stagger} initial="initial" animate="animate" className="max-w-4xl mx-auto">
          <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium mb-6">
            <Zap size={12} />
            AI-augmented team management for hardware builders
          </motion.div>
          <motion.h1 variants={fadeUp} className="text-5xl md:text-7xl font-bold tracking-tight leading-none mb-6">
            Build together.<br />
            <span className="text-gradient">Ship confidently.</span>
          </motion.h1>
          <motion.p variants={fadeUp} className="text-lg text-text-secondary max-w-2xl mx-auto mb-10 leading-relaxed">
            FORGE is an open-source project management platform purpose-built for robotics engineers and hardware developers. AI code review, org health briefings, BOM tracking, and GitHub integration — all in one place.
          </motion.p>
          <motion.div variants={fadeUp} className="flex items-center justify-center gap-4">
            <Link to="/auth?mode=signup" className="btn-primary flex items-center gap-2 px-6 py-3 text-base">
              Start building free <ArrowRight size={16} />
            </Link>
            <a href="https://github.com/Uddissh/forge-app" target="_blank" rel="noopener noreferrer" className="btn-ghost flex items-center gap-2 px-6 py-3 text-base">
              <GitBranch size={16} /> View on GitHub
            </a>
          </motion.div>
        </motion.div>
      </section>

      {/* Dashboard preview */}
      <section className="relative z-10 px-6 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          className="max-w-5xl mx-auto glass-card p-1 glow-primary"
        >
          <div className="bg-bg-elevated rounded-xl p-6 min-h-64 flex items-center justify-center">
            <div className="text-center text-text-muted">
              <div className="text-4xl mb-3">⚙</div>
              <div className="font-mono text-sm">FORGE Dashboard Preview</div>
              <div className="text-xs mt-1">Sign up to see it live</div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Features */}
      <section className="relative z-10 px-6 py-20">
        <div className="max-w-5xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <div className="text-xs text-text-muted uppercase tracking-widest mb-3">What FORGE does</div>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Everything your hardware team needs</h2>
          </motion.div>
          <div className="grid md:grid-cols-2 gap-6">
            {features.map((f, i) => (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                viewport={{ once: true }}
                className="glass-card-hover p-6"
              >
                <div className={`w-10 h-10 rounded-lg bg-white/[0.05] flex items-center justify-center mb-4 ${f.accent}`}>
                  <f.icon size={20} />
                </div>
                <h3 className="font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-text-secondary text-sm leading-relaxed">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Hierarchy section */}
      <section className="relative z-10 px-6 py-20 border-t border-white/[0.06]">
        <div className="max-w-3xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <h2 className="text-3xl font-bold tracking-tight mb-4">Built for real engineering teams</h2>
            <p className="text-text-secondary mb-10">Clean role hierarchy. Everyone sees exactly what they need.</p>
            <div className="glass-card p-8 text-left font-mono text-sm space-y-2">
              {[
                ['Org Admin', 'Full org oversight, briefings, all teams', 'text-primary'],
                ['Team Lead / Mentor', 'Manage projects, review AI output', 'text-amber'],
                ['Member', 'Create tasks, submit work, see their feedback', 'text-success'],
              ].map(([role, desc, color]) => (
                <div key={role} className="flex items-start gap-4">
                  <span className={`${color} font-medium w-44 shrink-0`}>{role}</span>
                  <span className="text-text-muted">{desc}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 px-6 py-24 text-center border-t border-white/[0.06]">
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
          <h2 className="text-4xl font-bold tracking-tight mb-4">Ready to forge something?</h2>
          <p className="text-text-secondary mb-8">Free forever. Open source. Self-hostable on your own Linux server.</p>
          <Link to="/auth?mode=signup" className="btn-primary inline-flex items-center gap-2 px-8 py-4 text-lg">
            Create your org <ArrowRight size={18} />
          </Link>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.06] px-8 py-6 flex items-center justify-between text-text-muted text-sm">
        <div className="flex items-center gap-2">
          <span>⚙</span>
          <span className="font-medium text-text-secondary">FORGE</span>
          <span>— Open source, free forever</span>
        </div>
        <a href="https://github.com/Uddissh/forge-app" target="_blank" rel="noopener noreferrer" className="hover:text-text-primary transition-colors">
          GitHub
        </a>
      </footer>
    </div>
  );
}
