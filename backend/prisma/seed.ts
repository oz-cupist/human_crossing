import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Wedding 싱글톤 보장
  const wedding = await prisma.wedding.upsert({
    where: { id: "main" },
    update: {},
    create: {
      id: "main",
      groomName: "김신랑",
      brideName: "이신부",
      weddingDate: new Date("2026-06-06T14:00:00+09:00"),
      timezone: "Asia/Seoul",
      heroImageUrl: "/animal_crossing_sky.png",
      groomMessage: "두 사람이 함께 만들어갈 새로운 시작에 함께해 주세요.",
      brideMessage: "귀한 걸음으로 축복해 주시면 감사하겠습니다.",
    },
  });

  // Venue가 아직 없으면 생성하고 Wedding에 연결
  if (!wedding.venueId) {
    const venue = await prisma.venue.create({
      data: {
        name: "더플라자호텔 그랜드볼룸",
        address: "서울특별시 중구 소공로 119",
        lat: 37.5648,
        lng: 126.9748,
      },
    });
    await prisma.wedding.update({
      where: { id: "main" },
      data: { venueId: venue.id },
    });
  }
  console.log("✅ Wedding seeded");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
