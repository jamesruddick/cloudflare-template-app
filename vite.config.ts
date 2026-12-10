import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { generateSitemap, stripHtmlComments } from './vite-plugins.ts';

function stripJsonComments(source: string): string {
  let out = '';
  let inString = false;
  let inLine = false;
  let inBlock = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    const next = source[i + 1];
    if (inLine) {
      if (c === '\n') {
        inLine = false;
        out += c;
      }
      continue;
    }
    if (inBlock) {
      if (c === '*' && next === '/') {
        inBlock = false;
        i++;
      }
      continue;
    }
    if (inString) {
      out += c;
      if (c === '\\') {
        out += next;
        i++;
      } else if (c === '"') {
        inString = false;
      }
      continue;
    }
    if (c === '"') {
      inString = true;
      out += c;
    } else if (c === '/' && next === '/') {
      inLine = true;
      i++;
    } else if (c === '/' && next === '*') {
      inBlock = true;
      i++;
    } else {
      out += c;
    }
  }
  return out;
}

function readEnvFile(file: string): Record<string, string> {
  let raw: string;
  try {
    raw = readFileSync(path.resolve(import.meta.dirname, file), 'utf8');
  } catch {
    return {};
  }
  const values: Record<string, string> = {};
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    values[trimmed.slice(0, eq).trim()] = trimmed
      .slice(eq + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
  }
  return values;
}

function assertDevSecrets(): void {
  const configPath = path.resolve(import.meta.dirname, 'wrangler.jsonc');
  const config = JSON.parse(stripJsonComments(readFileSync(configPath, 'utf8'))) as {
    secrets?: { required?: string[] };
  };
  const required = config.secrets?.required ?? [];
  if (required.length === 0) return;

  const available = { ...readEnvFile('.env'), ...readEnvFile('.dev.vars'), ...process.env };
  const missing = required.filter(name => (available[name] ?? '').trim() === '');
  if (missing.length === 0) return;

  console.error(
    [
      '',
      `\x1b[31m✘ Missing required secret${missing.length > 1 ? 's' : ''}:\x1b[0m ${missing.join(', ')}`,
      '',
      '  The dev server needs these, and would otherwise start and then fail at request time.',
      '',
      '    cp .dev.vars.example .dev.vars    # then fill in the values',
      '',
      '  Declared in wrangler.jsonc under `secrets.required`.',
      '',
    ].join('\n'),
  );
  process.exit(1);
}

function buildVersion(): { commit: string; dirty: boolean } {
  try {
    const commit = execSync('git rev-parse --short HEAD', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const status = execSync('git status --porcelain', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return { commit: commit.trim(), dirty: status.trim().length > 0 };
  } catch {
    return { commit: '', dirty: false };
  }
}

const DEV_PORT = 5173;

export default defineConfig(({ command }) => {
  if (command === 'serve') assertDevSecrets();

  return {
    root: 'frontend',
    server: { port: DEV_PORT, strictPort: true },
    define: {
      __BUILD_VERSION__: JSON.stringify(buildVersion()),
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'frontend/src'),
        '@worker': path.resolve(import.meta.dirname, 'src/index.ts'),
        '@shared': path.resolve(import.meta.dirname, 'src/shared'),
        '@ssr': path.resolve(import.meta.dirname, 'frontend/src/entry-server.tsx'),
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      cloudflare({
        configPath: path.resolve(import.meta.dirname, 'wrangler.jsonc'),
      }),
      generateSitemap(),
      stripHtmlComments(),
    ],
    build: {
      outDir: '../dist',
      emptyOutDir: true,
    },
    environments: {
      client: {
        build: {
          rolldownOptions: {
            output: {
              codeSplitting: { groups: [{ name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/ }] },
            },
          },
        },
      },
    },
  };
});
