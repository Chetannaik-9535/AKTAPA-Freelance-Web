import { spawnSync } from 'child_process';

const installOnly = process.argv.includes('--install-only');
const isWin = process.platform === 'win32';

const runStep = (label, args) => {
  console.log(`\n==> ${label}`);
  const result = isWin
    ? spawnSync('cmd.exe', ['/d', '/s', '/c', ['npm', ...args].join(' ')], { stdio: 'inherit' })
    : spawnSync('npm', args, { stdio: 'inherit' });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
};

// Always include devDependencies for client so Vite & Tailwind compile even when NODE_ENV=production
runStep('Installing backend server dependencies', ['install', '--prefix', 'server', '--no-audit', '--no-fund']);
runStep('Installing frontend client dependencies (including Vite build tools)', [
  'install',
  '--prefix',
  'client',
  '--include=dev',
  '--no-audit',
  '--no-fund'
]);

if (!installOnly) {
  runStep('Building frontend production bundle (client/dist)', ['run', 'build', '--prefix', 'client']);
}
