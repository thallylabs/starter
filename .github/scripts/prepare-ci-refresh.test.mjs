/** Check the release policy on a disposable copy, never on the shipping manifest. */
import assert from 'node:assert/strict'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { prepareCiRefresh } from './prepare-ci-refresh.mjs'

test('only the customer CI workflow, its contract and its direct inputs can refresh', t => {
  const root = mkdtempSync(join(tmpdir(), 'starter-ci-policy-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const manifest = JSON.parse(readFileSync('starter-release.json', 'utf8'))
  const paths = [
    '.github/scripts/ci-workflow.test.mjs',
    '.github/scripts/plan-managed-ci.mjs',
    '.github/scripts/verify-installed-navigation.mjs',
    '.github/scripts/verify-managed-content-assets.mjs',
    '.github/thally-tooling/package-lock.json',
    '.github/thally-tooling/package.json',
    '.github/workflows/ci.yml',
  ]
  for (const path of ['starter-release.json', ...paths]) {
    mkdirSync(dirname(join(root, path)), { recursive: true })
    copyFileSync(path, join(root, path))
  }
  const file = join(root, 'starter-release.json')
  for (let i = 0; i < 2; i++) {
    prepareCiRefresh(root)
    assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), {
      ...manifest, ownership: { ...manifest.ownership, pristineRefreshEligible: paths },
    })
  }
  manifest.ownership.pristineRefreshEligible = ['.github/**']
  writeFileSync(file, JSON.stringify(manifest))
  assert.throws(() => prepareCiRefresh(root))
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), manifest)
})
