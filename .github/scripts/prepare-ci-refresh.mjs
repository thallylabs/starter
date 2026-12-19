/**
 * Generate the optional CI ownership section for a reviewed starter release.
 * Maintainers run this explicitly in a candidate tree after updater rollout.
 * This script never runs in the weekly customer workflow.
 */
import assert from 'node:assert/strict'
import { lstatSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const files = [
  '.github/scripts/ci-workflow.test.mjs',
  '.github/scripts/plan-managed-ci.mjs',
  '.github/scripts/verify-installed-navigation.mjs',
  '.github/scripts/verify-managed-content-assets.mjs',
  '.github/thally-tooling/package-lock.json',
  '.github/thally-tooling/package.json',
  '.github/workflows/ci.yml',
]

/** Retain every other manifest field and refuse to replace a different policy. */
export function prepareCiRefresh(root) {
  const path = resolve(root, 'starter-release.json')
  assert.ok(lstatSync(path).isFile())
  const manifest = JSON.parse(readFileSync(path, 'utf8'))
  assert.equal(manifest.repository, 'thallylabs/starter')
  assert.ok(manifest.ownership.userOwnedNeverOverwrite.includes('.github/**'))
  if (manifest.ownership.pristineRefreshEligible !== undefined) {
    assert.deepEqual(manifest.ownership.pristineRefreshEligible, files)
  }
  for (const file of files) {
    const parts = file.split('/')
    assert.ok(lstatSync(resolve(root, parts[0])).isDirectory())
    assert.ok(lstatSync(resolve(root, parts[0], parts[1])).isDirectory())
    assert.ok(lstatSync(resolve(root, file)).isFile())
  }
  manifest.ownership.pristineRefreshEligible = files
  writeFileSync(path, JSON.stringify(manifest, null, 2) + '\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(process.argv[2], '--candidate', 'Specify --candidate in a disposable starter release checkout')
  prepareCiRefresh(process.cwd())
}
