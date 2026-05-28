import { PrismaClient } from "@prisma/client";
import { addDays, addHours, setHours, setMinutes, setSeconds } from "date-fns";

const db = new PrismaClient();

function at(base: Date, h: number, m = 0) {
  return setSeconds(setMinutes(setHours(base, h), m), 0);
}

async function main() {
  await db.event.deleteMany({ where: { source: "seed" } });

  const today = new Date();

  const seed = [
    {
      slug: "next-gen-roundtable-fall",
      title: "Next-Gen Roundtable: Stewardship in the Second Generation",
      description:
        "A closed-door conversation with three CBS alumni currently steering family enterprises across consumer, industrials, and real estate. We'll trade notes on governance, sibling dynamics, and the long handoff.",
      startsAt: at(addDays(today, 2), 18),
      endsAt: at(addDays(today, 2), 20),
      location: "Uris Hall 301",
      category: "PANEL",
    },
    {
      slug: "fbc-fall-mixer",
      title: "Fall Mixer at The Heights",
      description:
        "Drinks, light bites, and an opening night for our incoming MBA cohort. Family-business operators and the merely curious are equally welcome.",
      startsAt: at(addDays(today, 6), 19),
      endsAt: at(addDays(today, 6), 22),
      location: "The Heights, Morningside",
      category: "MIXER",
    },
    {
      slug: "milan-trek-italian-family-firms",
      title: "Milan Trek — Italian Family Firms",
      description:
        "Five days inside the Italian Mittelstand. Site visits with a fourth-generation luxury house, a publicly listed industrial group, and a private wine estate, plus dinners with the families behind them.",
      startsAt: addHours(addDays(today, 24), 9),
      endsAt: addHours(addDays(today, 28), 21),
      location: "Milan, Italy",
      category: "TREK",
    },
    {
      slug: "case-study-succession-at-a-publicly-listed-family-firm",
      title: "Case Workshop: Succession at a Publicly Listed Family Firm",
      description:
        "We'll work through the Mars-style governance puzzle with Prof. Belenzon. Read the case ahead — we will skip the recap.",
      startsAt: at(addDays(today, 12), 16),
      endsAt: at(addDays(today, 12), 18),
      location: "Warren Hall 207",
      category: "WORKSHOP",
    },
    {
      slug: "fireside-with-a-third-generation-founder",
      title: "Fireside with a Third-Generation Founder",
      description:
        "An on-the-record conversation about taking a family business public — and what it cost to do it well.",
      startsAt: at(addDays(today, 17), 17, 30),
      endsAt: at(addDays(today, 17), 19),
      location: "Geffen Hall, Manhattanville",
      category: "SPEAKER",
    },
    {
      slug: "alumni-reunion-brunch",
      title: "Alumni Reunion Brunch",
      description:
        "Returning alumni from the FBC's first decade gather for brunch with the current board. Open to all alums and current members.",
      startsAt: at(addDays(today, 34), 11),
      endsAt: at(addDays(today, 34), 14),
      location: "Low Library, Columbia University",
      category: "ALUMNI",
    },
    {
      slug: "past-panel-private-capital-and-the-family-office",
      title: "Past Panel: Private Capital & the Family Office",
      description:
        "A look back at our spring panel on family offices as direct investors. Recording and reading list in the resource library.",
      startsAt: at(addDays(today, -21), 18),
      endsAt: at(addDays(today, -21), 20),
      location: "Uris Hall 142",
      category: "PANEL",
    },
  ];

  for (const e of seed) {
    await db.event.upsert({
      where: { slug: e.slug },
      create: {
        ...e,
        source: "seed",
        status: "APPROVED",
      },
      update: {
        ...e,
        source: "seed",
        status: "APPROVED",
      },
    });
  }

  console.log(`Seeded ${seed.length} events.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
