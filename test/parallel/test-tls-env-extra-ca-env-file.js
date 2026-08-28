'use strict';
// Tests loading NODE_EXTRA_CA_CERTS from an env file and process environment
// precedence.

const common = require('../common');

if (!common.hasCrypto)
  common.skip('missing crypto');

const assert = require('node:assert');
const fs = require('node:fs');
const fixtures = require('../common/fixtures');
const tmpdir = require('../common/tmpdir');
const {
  spawnSyncAndExitWithoutError,
} = require('../common/child_process');

tmpdir.refresh();

const envFile = tmpdir.resolve('extra-ca.env');
const envFileCert = fixtures.path('keys', 'ca1-cert.pem');
const environmentCert = fixtures.path('keys', 'ca2-cert.pem');

fs.writeFileSync(envFile, `NODE_EXTRA_CA_CERTS=${envFileCert}\n`);

function readExtraCertificates(env, output) {
  spawnSyncAndExitWithoutError(
    process.execPath,
    [
      `--env-file=${envFile}`,
      fixtures.path('tls-get-ca-certificates.js'),
    ],
    {
      env: {
        ...env,
        CA_TYPE: 'extra',
        CA_OUT: output,
      },
    },
  );
  return JSON.parse(fs.readFileSync(output, 'utf8'));
}

const env = { ...process.env };
delete env.NODE_EXTRA_CA_CERTS;

assert.deepStrictEqual(
  readExtraCertificates(
    { ...env, NODE_EXTRA_CA_CERTS: environmentCert },
    tmpdir.resolve('environment-extra-ca.json'),
  ),
  [fixtures.readKey('ca2-cert.pem', 'utf8')],
);

assert.deepStrictEqual(
  readExtraCertificates(
    { ...env, NODE_EXTRA_CA_CERTS: '' },
    tmpdir.resolve('empty-environment-extra-ca.json'),
  ),
  [],
);

assert.deepStrictEqual(
  readExtraCertificates(env, tmpdir.resolve('env-file-extra-ca.json')),
  [fixtures.readKey('ca1-cert.pem', 'utf8')],
);
