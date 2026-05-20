import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const routings = [
  { label: 'ozgur_gur_cto', displayName: 'CTO - Özgür Gür', email: 'nisaselvi.002@gmail.com' },
  { label: 'human_resources', displayName: 'İnsan Kaynakları', email: 'nisaselvi.002@gmail.com' },
  { label: 'road_export', displayName: 'Karayolu İhracat', email: 'nisaselvi.002@gmail.com' },
  { label: 'road_import', displayName: 'Karayolu İthalat', email: 'nisaselvi.002@gmail.com' },
  { label: 'management_committee', displayName: 'Yönetim Komitesi', email: 'nisaselvi.002@gmail.com' },
  { label: 'air_freight', displayName: 'Havayolu', email: 'nisaselvi.002@gmail.com' },
  { label: 'sea_freight', displayName: 'Denizyolu', email: 'nisaselvi.002@gmail.com' },
  { label: 'driver_application', displayName: 'Sürücü Başvurusu', email: 'nisaselvi.002@gmail.com' },
  { label: 'project', displayName: 'Proje', email: 'nisaselvi.002@gmail.com' },
  { label: 'other', displayName: 'Diğer', email: 'nisaselvi.002@gmail.com' },
];

async function main() {
  for (const routing of routings) {
    await prisma.departmentRouting.upsert({
      where: { label: routing.label },
      update: { displayName: routing.displayName, email: routing.email },
      create: routing,
    });
  }
  console.log('DepartmentRouting seed tamamlandı.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
