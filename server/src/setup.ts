// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import { migrate } from './db';
import { seedDemo } from './seed';

async function main() {
  await migrate();
  if (process.argv.includes('--seed')) await seedDemo();
  console.log(process.argv.includes('--seed') ? 'Lekka migration and versioned demo seed complete.' : 'Lekka additive migrations complete.');
}

main().then(() => process.exit(0)).catch(error => {
  console.error('Lekka database preparation failed:', error instanceof Error ? error.message : 'Unknown error');
  process.exit(1);
});
