import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesText = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('firestore.rules enforces global default-deny catch-all first', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2';/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
});

test('firestore.rules covers every collection declared in firebase-blueprint.json', () => {
  const collections = Object.keys(blueprint.firestore);
  assert.ok(collections.length >= 7);
  for (const collectionPath of collections) {
    const cleanPath = collectionPath.replace(/^\//, '');
    assert.ok(
      rulesText.includes(`match /${cleanPath}`),
      `Missing match block for collection /${cleanPath}`
    );
  }
});

test('Dirty Dozen #1-4: enforces strict key whitelisting, initial status lock, and PII isolation', () => {
  assert.match(rulesText, /data\.keys\(\)\.hasAll\(/);
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
  assert.match(rulesText, /incoming\(\)\.status == 'new'/);
  assert.match(rulesText, /incoming\(\)\.adminNotes == ''/);
  assert.match(
    rulesText,
    /match \/submissions\/\{referenceId\}[\s\S]*allow get: if isVerifiedUser\(\) && isValidReferenceId\(referenceId\) && isAdmin\(\);/
  );
  assert.match(
    rulesText,
    /match \/submission_status\/\{referenceId\}[\s\S]*allow list: if isVerifiedUser\(\) && resource\.data\.referenceId is string && isAdmin\(\);/
  );
});

test('Dirty Dozen #5-8: enforces verified admin email, blocks self-assigned admin, enforces atomicity and ID regex', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(
    rulesText,
    /match \/admins\/\{userId\}[\s\S]*allow create: if isVerifiedUser\(\)[\s\S]*&& isAdmin\(\);/
  );
  assert.match(
    rulesText,
    /existsAfter\(\/databases\/\$\(database\)\/documents\/submission_status\/\$\(referenceId\)\)/
  );
  assert.match(
    rulesText,
    /existsAfter\(\/databases\/\$\(database\)\/documents\/submissions\/\$\(referenceId\)\)/
  );
  assert.match(rulesText, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
  assert.match(rulesText, /id\.matches\('\^PZ-\(QTE\|APP\)-\[A-Z0-9\]\{6\}\$'\)/);
});

test('Dirty Dozen #9-12: enforces string bounds, server timestamps, immutability, and array element guards', () => {
  assert.match(rulesText, /isValidString\(data\.notes, 0, 1500\)/);
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /data\.updatedAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.referenceId == existing\(\)\.referenceId/);
  assert.match(rulesText, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  assert.match(rulesText, /listVal\[0\] is string && listVal\[0\]\.size\(\) <= 240/);
});
