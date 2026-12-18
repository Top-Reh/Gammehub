// Sample data must never reach the real website. Stops the script unless the database is on this computer.
export function requireLocalDatabase(uri) {
  if (/^mongodb:\/\/([^@/]*@)?(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|\?|$)/.test(uri ?? '')) return;
  console.error('Refusing to load sample data: MONGO_URI is not a database on this computer.');
  console.error('For a local one, set MONGO_URI=mongodb://127.0.0.1:27017/gaming-web for this command.');
  process.exit(1);
}
