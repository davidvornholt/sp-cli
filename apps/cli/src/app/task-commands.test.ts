import { afterEach, beforeEach, describe, expect, it, spyOn } from 'bun:test';
// biome-ignore lint/correctness/noNodejsModules: silences the JSON that output.ts writes to stdout
import process from 'node:process';
import { BunServices } from '@effect/platform-bun';
import { ConfigProvider, Effect } from 'effect';
import { Command } from 'effect/cli';
import { root } from './root';
import { tasks } from './task-commands';

type Sent = {
  readonly method: string;
  readonly path: string;
  readonly body: unknown;
};

// Stands in for the app and records each request, so no test reaches a running
// Super Productivity.
let sent: Array<Sent> = [];

const fakeFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
  const request = new Request(input, init);
  const { pathname } = new URL(request.url);
  const text = await request.text();
  sent.push({
    method: request.method,
    path: pathname,
    body: text === '' ? undefined : JSON.parse(text),
  });
  return Response.json({
    ok: true,
    data: pathname === '/projects' ? [{ id: 'p1', title: 'Home' }] : {},
  });
}) as typeof globalThis.fetch;

const sp = root.pipe(Command.withSubcommands([tasks]));

// The token comes from config, so the real token file stays unread, and
// without SP_HOST the connection stays local, where the fake fetch answers.
const tokenVariable = 'SP_TOKEN';
const testConfig = ConfigProvider.layer(
  ConfigProvider.fromEnvRecord({ [tokenVariable]: 'test-token' }),
);

const run = (...args: ReadonlyArray<string>) =>
  Effect.runPromise(
    Command.runWith(sp, { version: 'test' })(['tasks', ...args]).pipe(
      Effect.provide(BunServices.layer),
      Effect.provide(testConfig),
      Effect.result,
    ),
  );

const realFetch = globalThis.fetch;

let stdout: ReturnType<typeof spyOn>;

beforeEach(() => {
  sent = [];
  globalThis.fetch = fakeFetch;
  stdout = spyOn(process.stdout, 'write').mockImplementation(() => true);
});

afterEach(() => {
  globalThis.fetch = realFetch;
  stdout.mockRestore();
});

describe('sp tasks add', () => {
  it("creates a task in a project's backlog", async () => {
    await run('add', 'Read later', '--project', 'home', '--backlog');
    expect(sent.at(-1)).toEqual({
      method: 'POST',
      path: '/tasks',
      body: { title: 'Read later', projectId: 'p1', isBacklog: true },
    });
  });

  it('leaves the placement out without --backlog', async () => {
    await run('add', 'Read later', '--project', 'home');
    expect(sent.at(-1)?.body).toEqual({ title: 'Read later', projectId: 'p1' });
  });

  it.each([
    [['add', 'Read later', '--backlog'], '--backlog needs --project'],
    [['add', 'Read later', '--parent', 't1', '--backlog'], 'inherit'],
  ])('rejects %j before calling the app', async (args, message) => {
    expect(await run(...args)).toMatchObject({
      _tag: 'Failure',
      failure: {
        _tag: 'InvalidInput',
        message: expect.stringContaining(message),
      },
    });
    expect(sent).toEqual([]);
  });
});

describe('sp tasks update', () => {
  it.each([
    ['--backlog', true],
    ['--no-backlog', false],
  ])('sends only the placement for %s', async (option, isBacklog) => {
    await run('update', 't1', option);
    expect(sent).toEqual([
      { method: 'PATCH', path: '/tasks/t1', body: { isBacklog } },
    ]);
  });
});
