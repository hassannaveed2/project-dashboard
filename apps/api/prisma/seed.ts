import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database…');

  const adminHash  = await bcrypt.hash('admin123', 12);
  const memberHash = await bcrypt.hash('password123', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@demo.com' },
    update: {},
    create: { email: 'admin@demo.com', name: 'Admin User', passwordHash: adminHash, role: 'ADMIN' },
  });

  const alice = await prisma.user.upsert({
    where: { email: 'alice@demo.com' },
    update: {},
    create: { email: 'alice@demo.com', name: 'Alice Chen', passwordHash: memberHash, role: 'MEMBER' },
  });

  const bob = await prisma.user.upsert({
    where: { email: 'bob@demo.com' },
    update: {},
    create: { email: 'bob@demo.com', name: 'Bob Martinez', passwordHash: memberHash, role: 'MEMBER' },
  });

  // Project 1: Website Launch
  await prisma.project.upsert({
    where: { id: 'seed-project-1' },
    update: {},
    create: {
      id: 'seed-project-1',
      name: 'Website Launch 2024',
      description: 'Redesign and launch the company website',
      ownerId: admin.id,
      members: { connect: [{ id: admin.id }, { id: alice.id }, { id: bob.id }] },
      columns: {
        create: [
          {
            title: 'New Requests', order: 0,
            tasks: {
              create: [
                { title: 'New user templates for a fintech app', status: 'STARTED', priority: 'P2', order: 0, assigneeId: alice.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), coverImage: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400&q=80' },
                { title: 'Mobile App Wireframes', status: 'STARTED', priority: 'P1', order: 1, assigneeId: bob.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08') },
                { title: 'New Pricing System Update', status: 'STARTED', priority: 'P1', order: 2, assigneeId: alice.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08') },
              ],
            },
          },
          {
            title: 'Assigned', order: 1,
            tasks: {
              create: [
                { title: 'Backend enhancements and performance improvements', status: 'ONGOING', priority: 'P2', order: 0, assigneeId: admin.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), likeCount: 7 },
                { title: 'Customer Reporting', status: 'NOT_STARTED', priority: 'P1', order: 1, assigneeId: alice.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), commentCount: 88, likeCount: 2 },
                { title: 'Offline Mode Functionality', status: 'STARTED', priority: 'P2', order: 2, assigneeId: bob.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), commentCount: 1, likeCount: 2 },
                { title: 'User Community Launch Enhancements', status: 'NOT_STARTED', priority: 'P3', order: 3, assigneeId: alice.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), commentCount: 11 },
              ],
            },
          },
          {
            title: 'In Progress', order: 2,
            tasks: {
              create: [
                { title: 'Upgrade and payment options', status: 'IN_PROGRESS', priority: 'P2', order: 0, assigneeId: bob.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), commentCount: 97, likeCount: 668, coverImage: 'https://images.unsplash.com/photo-1606229365485-93a3b8ee0385?w=400&q=80' },
                { title: 'In-product education', status: 'NOT_STARTED', priority: 'P3', order: 1, assigneeId: alice.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), likeCount: 2 },
                { title: 'App design refresh', status: 'IN_PROGRESS', priority: 'P3', order: 2, assigneeId: admin.id, startDate: new Date('2024-12-02'), dueDate: new Date('2024-12-08'), commentCount: 34 },
              ],
            },
          },
          {
            title: 'Done', order: 3,
            tasks: {
              create: [
                { title: 'Initial project setup', status: 'COMPLETE', priority: 'P1', order: 0, assigneeId: admin.id },
                { title: 'Design system tokens', status: 'COMPLETE', priority: 'P2', order: 1, assigneeId: alice.id },
              ],
            },
          },
        ],
      },
    },
  });

  // Project 2: Mobile App
  await prisma.project.upsert({
    where: { id: 'seed-project-2' },
    update: {},
    create: {
      id: 'seed-project-2',
      name: 'Mobile App v2',
      description: 'Cross-platform mobile app rewrite',
      ownerId: alice.id,
      members: { connect: [{ id: alice.id }, { id: bob.id }] },
      columns: {
        create: [
          { title: 'Backlog', order: 0, tasks: { create: [{ title: 'Research competitor apps', status: 'NOT_STARTED', priority: 'P2', order: 0, assigneeId: alice.id }] } },
          { title: 'In Progress', order: 1, tasks: { create: [{ title: 'Auth flow screens', status: 'IN_PROGRESS', priority: 'P1', order: 0, assigneeId: bob.id }] } },
          { title: 'Review', order: 2, tasks: { create: [] } },
          { title: 'Done', order: 3, tasks: { create: [{ title: 'Project kickoff', status: 'COMPLETE', priority: 'P3', order: 0, assigneeId: alice.id }] } },
        ],
      },
    },
  });

  console.log('✓ Seed complete');
  console.log('  Admin:  admin@demo.com / admin123');
  console.log('  Alice:  alice@demo.com / password123');
  console.log('  Bob:    bob@demo.com   / password123');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
