import { spawnSync } from 'node:child_process';

export function upgradePlan({ targets = [] } = {}) {
  const targetArg = targets.length ? targets.join(',') : '<target>';
  return {
    installCommand: 'npm install -g @damiangilgonzalez/agent-harness@latest',
    syncCommand: `agent-harness sync --target ${targetArg}`,
  };
}

export function runUpgrade({ targets = [], dryRun = false, global = false } = {}) {
  const plan = upgradePlan({ targets });
  if (dryRun || !global) return { ran: false, plan };

  const result = spawnSync('npm', ['install', '-g', '@damiangilgonzalez/agent-harness@latest'], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error('npm global upgrade failed');
  return { ran: true, plan };
}
