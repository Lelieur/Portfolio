import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { testClient, prepareDatabase } from '../database.mjs';
import { createPrismaVersionedContentStore, createVersionedContentBoundary } from '../../src/server/content/boundary.ts';

test('PostgreSQL preserves private drafts, published snapshots and domain isolation', async () => {
  prepareDatabase();
  const prisma = testClient();
  const id = `integration-${randomUUID()}`;
  const thoughts = createVersionedContentBoundary(createPrismaVersionedContentStore<{ title: string }>(prisma, 'thoughts'));
  const projects = createVersionedContentBoundary(createPrismaVersionedContentStore<{ title: string }>(prisma, 'projects'));
  try {
    await thoughts.saveDraft(id, { title: 'First draft' });
    assert.equal(await thoughts.getPublic(id), null);
    await thoughts.publish(id);
    await thoughts.saveDraft(id, { title: 'Private revision' });
    assert.deepEqual(await thoughts.getPublic(id), { title: 'First draft' });
    assert.deepEqual((await thoughts.getPreview(id))?.draft, { title: 'Private revision' });
    await projects.saveDraft(id, { title: 'Separate domain' });
    assert.equal(await projects.getPublic(id), null);
    await thoughts.publish(id);
    assert.deepEqual(await thoughts.getPublic(id), { title: 'Private revision' });
    await thoughts.unpublish(id);
    assert.equal(await thoughts.getPublic(id), null);
    assert.deepEqual((await thoughts.getPreview(id))?.draft, { title: 'Private revision' });
  } finally {
    await prisma.contentDocument.deleteMany({ where: { contentKey: id, domain: { in: ['thoughts', 'projects'] } } });
    await prisma.$disconnect();
  }
});
