import { prisma } from '../src/config/prisma';
import { CodingService } from '../src/services/coding.service';

CodingService.seedInitialChallenges()
  .then(() => console.log('Coding challenge catalog seeded.'))
  .catch(error => {
    console.error('Failed to seed coding challenge catalog:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());