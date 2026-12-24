import { afterAll, beforeAll, describe, expect, it } from 'bun:test';
// biome-ignore lint/correctness/noNodejsModules: reads the OS to skip this test on Windows, which has no mktemp or env -i
import process from 'node:process';

// Agents run sp inside repositories that other people wrote, so the compiled
// command must not load their bunfig.toml or .env.
describe.skipIf(process.platform === 'win32')('compiled sp', () => {
  let folder: string;

  beforeAll(async () => {
    folder = (await Bun.$`mktemp -d`.text()).trim();
    await Promise.all([
      Bun.write(`${folder}/bunfig.toml`, 'preload = ["./preload.ts"]\n'),
      Bun.write(`${folder}/preload.ts`, 'console.log("preloaded");\n'),
      Bun.write(`${folder}/.env`, `XDG_CONFIG_HOME=${folder}/from-dotenv\n`),
    ]);
  });

  afterAll(async () => {
    await Bun.$`rm -rf ${folder}`.quiet();
  });

  it('runs no code and takes no settings from the folder it starts in', async () => {
    const binary = `${folder}/sp`;
    await Bun.$`bun run build --outfile ${binary}`
      .cwd(`${import.meta.dir}/../..`)
      .quiet();
    // No token file exists, so sp stops before any request and names the
    // path it looked in, which shows whether the .env set XDG_CONFIG_HOME.
    const { stdout, stderr } =
      await Bun.$`env -i HOME=${folder} ${binary} status`
        .cwd(folder)
        .nothrow()
        .quiet();
    const output = `${stdout}${stderr}`;
    expect(output).not.toContain('preloaded');
    expect(output).toContain(`${folder}/.config/superProductivity`);
  });
});
