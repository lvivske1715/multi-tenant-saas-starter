export function testEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set. Run yarn db:env:test > .env.test`);
  return value;
}
