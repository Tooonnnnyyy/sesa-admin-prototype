/**
 * [INPUT]: depends on types from ./types, project from ./model (request base values), GITHUB_REPO
 *          from ./options, defaultLayout from ./widgets.
 * [OUTPUT]: seed(now) → Data; GITHUB_SNAPSHOT (offline fallback for the GitHub widget).
 * [POS]: the only fixture source. Team roster, photos, titles and links mirror the public About page;
 *        three past events and twelve resources mirror the public Events/Resources pages (2026-11-27).
 *        Emails are omitted on purpose. Upcoming events, registrations, requests and audit rows are
 *        sample data so every workflow state is visible.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { project } from "./model.ts";
import { GITHUB_REPO } from "./options.ts";
import type {
    AuditEntry,
    ChangeRequest,
    Data,
    Member,
    Registration,
    RegistrationStatus,
    Resource,
    SesaEvent,
    Team,
} from "./types.ts";
import { defaultLayout } from "./widgets.ts";

const IMG = "https://dkfgekwffkyxixrsgaml.supabase.co/storage/v1/object/public/team_images/";
const EV = "https://dkfgekwffkyxixrsgaml.supabase.co/storage/v1/object/public/events_images/";
const SITE = "https://www.sesa-aegl.ca";

const TEAMS: [string, string, string, string, string][] = [
    [
        "codirectors",
        "Co-Directors",
        "Codirection",
        "Oversee projects and support every team.",
        "Supervisent les projets et soutiennent les équipes.",
    ],
    [
        "partnerships",
        "Partnerships",
        "Partenariats",
        "Sponsors, partners and stakeholders.",
        "Commanditaires, partenaires et intervenants.",
    ],
    [
        "logistics",
        "Events",
        "Événements",
        "Workshops, seminars and conferences.",
        "Ateliers, séminaires et conférences.",
    ],
    [
        "communications",
        "Communications",
        "Communications",
        "Social media, web design and outreach.",
        "Réseaux sociaux, design web et rayonnement.",
    ],
    [
        "development",
        "Development",
        "Développement",
        "Builds and maintains the website.",
        "Construit et maintient le site web.",
    ],
    [
        "academics",
        "Academic",
        "Académique",
        "Curates resources and academic support.",
        "Organise les ressources et le soutien académique.",
    ],
    [
        "advisors",
        "Advisors",
        "Conseillers",
        "Mentors who guide the team.",
        "Mentors qui guident l’équipe.",
    ],
];

// name, team, lead, title, image, linkedin, github, portfolio
type Row = [string, string, boolean, string, string, string?, string?, string?];
const ROSTER: Row[] = [
    [
        "Rolf Addoumie",
        "codirectors",
        true,
        "Co-Director",
        "4a99d2a0-c065-47b3-81f8-a65783e4d3f7.webp",
        "rolfaddoumie",
    ],
    [
        "Rayen Ben Tamarzizt",
        "codirectors",
        true,
        "Co-Director",
        "1f604240-f5be-4cbe-b76b-8582e7935889.webp",
        "rayen-ben-tamarzizt-9001152b3",
        "Rayen-BT",
    ],
    [
        "Vinusha Uthayakumar",
        "codirectors",
        true,
        "Co-Director",
        "054d3a5e-e0a9-42a1-ae8a-c430ecf54ec5.webp",
        "vinusha-uthayakumar",
        "vinushau",
    ],
    [
        "Dragos Daiciulescu",
        "partnerships",
        true,
        "Partnerships Lead",
        "e2eb7ddb-5fd2-4092-b257-06f50958e795.webp",
        "dragos-daiciulescu",
    ],
    [
        "Aryan Gupta",
        "partnerships",
        true,
        "Partnerships Lead",
        "104c61c4-ef67-450c-a7a0-7d2a2efb87f7.webp",
        "aryangupta16",
        "aryangupta2",
    ],
    [
        "Raman Gupta",
        "partnerships",
        true,
        "Partnerships Lead",
        "acbb5cbf-31bc-48cd-a3e8-d7fed8ed0135.webp",
        "gupta-raman",
        "g-raman",
        "https://raman.codes/",
    ],
    [
        "Mehdi Semmar",
        "logistics",
        true,
        "Events Lead",
        "83f18a85-0b3e-4eba-a18c-f0f8f32e6d48.webp",
        "mehdi-semmar-946a1b27b",
        "FtKuBo",
        "https://mehdisemmar.me/",
    ],
    [
        "Yanis Siani",
        "logistics",
        false,
        "Events Coordinator",
        "9a91c947-3089-4812-b6dd-f09c21172b42.jpg",
        "yanis-siani",
    ],
    [
        "Tony Okereke",
        "logistics",
        false,
        "Events Coordinator",
        "6f200082-f8d2-4163-9255-c0453161d0a3.jpg",
        "tony-okereke",
    ],
    [
        "Aednah Anish",
        "logistics",
        false,
        "Events Coordinator",
        "e33f9933-0487-4830-8ba2-61d6e8ea165d.jpg",
        "aednah-a-7a8116344",
    ],
    [
        "Sophia Hopkins",
        "communications",
        true,
        "Communications Lead",
        "902ee8ad-265a-4227-b48c-459be6eb01d2.webp",
        "sophia-hopkins-635001336",
        "sophiahopk012",
    ],
    [
        "Zachary Velker",
        "communications",
        false,
        "Communications Coordinator",
        "532fa07d-10bd-4aec-a806-689c2e99aa3f.jpg",
        "zachary-velker",
        "Velker878",
    ],
    [
        "Fatima Kanj",
        "communications",
        false,
        "Communications Coordinator",
        "af0f92ea-9a0e-42db-94b8-8b780bfe26e3.jpg",
        "fatima-k-7798a2246",
        "fkanj70",
    ],
    [
        "Batool Agiel",
        "communications",
        false,
        "Communications Coordinator",
        "13583a8a-112a-4052-8746-0e48eb0c0f29.jpg",
        "batool-agiel-bbb55a298",
        "batoolag",
    ],
    [
        "Adam Thompson-Sharpe",
        "development",
        true,
        "Development Lead",
        "85c1a454-450d-43a1-8bd7-c36e5cb7d7b5.webp",
        "adamts",
        "MysteryBlokHed",
    ],
    [
        "Jean-François Gamache",
        "development",
        false,
        "Developer",
        "ce29bb3f-511b-46dd-ad69-766ac46b398b.jpg",
        "jean-francoisgamache",
        "8x5y1a",
        "https://jeffgamache.com/",
    ],
    [
        "Évence Batobo",
        "development",
        false,
        "Developer",
        "b63c69da-3570-488d-a068-a2454a60bd28.jpg",
        "%C3%A9vence-batobo-320a33288",
        "Asvo777",
    ],
    [
        "Kouakou Jedidiah Ange-Emmanuel",
        "academics",
        true,
        "Academic Lead",
        "6fc7f27c-f3a3-4916-a74f-5ef44604c8f2.webp",
        "angemmanuel-kouakou",
        "ARelaxedScholar",
    ],
    [
        "Taha Rashid",
        "academics",
        false,
        "Academic Coordinator",
        "9d14f7b1-c380-4a39-87f1-78cdfca53026.jpg",
        "taha-rashid192",
        "TheBossT910",
    ],
    [
        "Thomas Li",
        "academics",
        false,
        "Academic Coordinator",
        "d4589b3d-2ca0-4b83-b10b-393d219d0005.webp",
        "thomas-li-softwareeng",
    ],
    ...(
        [
            ["Sanika Sisodia", "85c60ef5-2591-4643-8405-cf4934373efa.webp"],
            ["Ichrak El Hatimi", "69838f8a-ae44-4762-8355-7e5a08f63f38.webp"],
            ["Riki McAlear", "2545d2f0-414c-42fd-98b9-ae4815c46b44.jpg"],
            ["Tazim Khan", "3a083527-6870-4b10-9607-a40639cf291c.webp"],
            ["Mary Velez", "5ed80c3d-7ff4-4d31-af7c-96232955008b.webp"],
            ["Deniz Jasarbasic", "5a037d91-dcc9-4678-b2dd-bad94f5d9071.webp"],
            ["Shirina Huang", "eb5476c1-e05b-4796-bc8c-9bcbda34c8b9.webp"],
            ["Priya Dharmendra Kumar", "148639d8-1b8d-4fa9-808a-843065355537.webp"],
            ["Bilal Shaikh", "fea40f24-f0df-4789-8bc8-8122790d4f8c.jpeg"],
            ["Asad Ali", "1b082130-6ccc-4756-b909-a09ab4cf4ce2.webp"],
            ["Anthony Le", "a05045dc-0a77-4c6d-8e1f-12a5a1ec5650.webp"],
            ["Peter Bou-Farah", "bd4f51d9-0c85-46b7-a48b-3b956451e96b.jpeg"],
            ["Ayushi Dosieah", "cfe0f3d4-5945-4444-a3a9-dc89cca1d012.webp"],
            ["Jack Mackenzie", "e8480931-6d7b-4b02-8fb9-62d49ef1c0be.webp"],
            ["Nodshley Marcelin", "f0e91eee-c4a4-4173-8f5c-9c4cc861380c.webp"],
            ["Kelly Gao", "f952683e-d8ff-4665-a4e0-ce6b7a6fc074.jpg"],
        ] as const
    ).map(([name, img]): Row => [name, "advisors", false, "Advisor", img]),
];

export const slug = (name: string) =>
    name
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

/** Deterministic PRNG so fixtures are stable across reloads and tests. */
function rng(seed: number) {
    let s = seed >>> 0;
    return () => {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 2 ** 32;
    };
}

const FIRST = [
    "Alex",
    "Sam",
    "Jordan",
    "Taylor",
    "Casey",
    "Riley",
    "Morgan",
    "Avery",
    "Noah",
    "Maya",
    "Leo",
    "Zoe",
    "Omar",
    "Lina",
    "Ethan",
    "Chloé",
    "Hugo",
    "Inès",
    "Kai",
    "Nora",
];
const LAST = [
    "Martin",
    "Tremblay",
    "Nguyen",
    "Roy",
    "Singh",
    "Gagnon",
    "Chen",
    "Côté",
    "Patel",
    "Lee",
    "Bouchard",
    "Kim",
    "Ali",
    "Lavoie",
    "Wong",
];
const PROGRAMS = ["SEG", "CSI", "CEG", "ELG", "MAT", "Alumni"];

function registrations(
    eventId: string,
    count: number,
    start: Date,
    seedNum: number,
    now: Date,
): Registration[] {
    const rand = rng(seedNum);
    return Array.from({ length: count }, (_, i) => {
        const latest = Math.min(start.getTime(), now.getTime()) - 3_600_000;
        const registered = new Date(latest - rand() * 20 * 86_400_000);
        const roll = rand();
        const status: RegistrationStatus =
            roll < 0.12
                ? "cancelled"
                : roll < 0.18
                  ? "waitlisted"
                  : start.getTime() < now.getTime() && roll < 0.8
                    ? "checkedIn"
                    : "registered";
        const name = `${FIRST[Math.floor(rand() * FIRST.length)]} ${LAST[Math.floor(rand() * LAST.length)]}`;
        return {
            id: `${eventId}-r${i}`,
            name,
            email: `${slug(name)}.${i}@example.org`,
            program: PROGRAMS[Math.floor(rand() * PROGRAMS.length)] ?? "SEG",
            status,
            registeredAt: registered.toISOString(),
            cancelledAt:
                status === "cancelled"
                    ? new Date(
                          registered.getTime() + rand() * (latest - registered.getTime()),
                      ).toISOString()
                    : null,
            checkedInAt: status === "checkedIn" ? start.toISOString() : null,
        };
    });
}

type EvSeed = {
    id: string;
    en: [string, string, string];
    fr: [string, string, string];
    type: string;
    location: string;
    start: Date;
    hours: number;
    image: string;
    capacity: number;
    regs: number;
    goLive: Date | null;
    announced: boolean;
};

function makeEvent(s: EvSeed, now: Date, n: number): SesaEvent {
    const end = new Date(s.start.getTime() + s.hours * 3_600_000);
    return {
        id: s.id,
        startTime: s.start.toISOString(),
        endTime: end.toISOString(),
        type: s.type,
        location: s.location,
        imageUrl: s.image,
        detailsUrl: `${SITE}/en/events`,
        registrationUrl: `${SITE}/en/events`,
        i18n: {
            en: { title: s.en[0], description: s.en[1], imageAlt: s.en[2] },
            fr: { title: s.fr[0], description: s.fr[1], imageAlt: s.fr[2] },
        },
        capacity: s.capacity,
        goLiveAt: s.goLive?.toISOString() ?? null,
        announcedAt: s.announced ? (s.goLive ?? s.start).toISOString() : null,
        channels: { website: true, discord: true },
        cancelledAt: null,
        createdAt: new Date(s.start.getTime() - 30 * 86_400_000).toISOString(),
        updatedAt: new Date(Math.min(now.getTime(), s.start.getTime())).toISOString(),
        registrations: registrations(s.id, s.regs, s.start, n * 97 + 13, now),
    };
}

const at = (base: Date, days: number, hour = 18) => {
    const d = new Date(base);
    d.setDate(d.getDate() + days);
    d.setHours(hour, 0, 0, 0);
    return d;
};

function events(now: Date): SesaEvent[] {
    const list: EvSeed[] = [
        {
            id: "career-panel-2025",
            en: [
                "Career Panel",
                "Hear from engineers at Meta, Apple, Microsoft, Amazon, Google, DoorDash, Datadog, Shopify and Dropbox, with CS creator Aiden Ouckama.",
                "Career Panel speakers and company logos",
            ],
            fr: [
                "Panel carrières",
                "Des ingénieurs de Meta, Apple, Microsoft, Amazon, Google, DoorDash, Datadog, Shopify et Dropbox, avec le créateur Aiden Ouckama.",
                "Conférenciers du panel carrières et logos des entreprises",
            ],
            type: "networking",
            location: "STM 117",
            start: new Date("2025-10-07T22:00:00Z"),
            hours: 3,
            image: `${EV}2025-10-07/career-panel.png`,
            capacity: 120,
            regs: 112,
            goLive: new Date("2025-09-25T16:00:00Z"),
            announced: true,
        },
        {
            id: "warp-ai-tools-2025",
            en: [
                "AI Tools Workshop Sponsored by Warp",
                "From writing commands faster to streamlining your whole workflow: code smarter, not harder.",
                "Event title and date with a screenshot of the Warp terminal",
            ],
            fr: [
                "Atelier d’outils IA présenté par Warp",
                "Écrivez vos commandes plus vite et simplifiez votre flux de travail : codez plus intelligemment.",
                "Titre et date de l’événement avec une capture du terminal Warp",
            ],
            type: "workshop",
            location: "STM 117",
            start: new Date("2025-09-16T19:00:00Z"),
            hours: 3,
            image: `${EV}2025-09-16/warp.png`,
            capacity: 80,
            regs: 74,
            goLive: new Date("2025-09-05T16:00:00Z"),
            announced: true,
        },
        {
            id: "warp-masterclass-2025",
            en: [
                "Warp AI Masterclass",
                "Hands-on demo of Warp’s AI terminal, Q&A with a Warp rep, prizes and free pizza. Registration required.",
                "Warp logo",
            ],
            fr: [
                "Classe de maître Warp IA",
                "Démo pratique du terminal IA de Warp, questions avec un représentant, prix et pizza gratuite. Inscription requise.",
                "Logo de Warp",
            ],
            type: "workshop",
            location: "STM 117",
            start: new Date("2025-03-04T21:00:00Z"),
            hours: 2,
            image: `${SITE}/imgs/Events/warp.webp`,
            capacity: 60,
            regs: 58,
            goLive: new Date("2025-02-20T16:00:00Z"),
            announced: true,
        },
        {
            id: "resume-night-2026",
            en: [
                "Resume Review Night",
                "Bring your resume and get one-on-one feedback from SESA alumni before co-op applications open.",
                "Students reviewing resumes at a table",
            ],
            fr: [
                "Soirée de révision de CV",
                "Apportez votre CV et recevez des conseils individuels d’anciens de l’AEGL avant les candidatures COOP.",
                "Étudiants qui révisent des CV à une table",
            ],
            type: "networking",
            location: "SITE Atrium",
            start: at(now, 6),
            hours: 2,
            image: `${SITE}/imgs/Events/social.webp`,
            capacity: 50,
            regs: 41,
            goLive: at(now, 1, 10),
            announced: false,
        },
        {
            id: "term-social-2026",
            en: [
                "End-of-term Social",
                "Games, snacks and a break before exams. Open to all students.",
                "Students at a SESA social night",
            ],
            fr: [
                "Soirée de fin de session",
                "Jeux, collations et une pause avant les examens. Ouvert à tous.",
                "Étudiants à une soirée sociale de l’AEGL",
            ],
            type: "social",
            location: "STM 117",
            start: at(now, 13),
            hours: 3,
            image: `${SITE}/imgs/Events/social2.webp`,
            capacity: 90,
            regs: 63,
            goLive: at(now, -4, 10),
            announced: true,
        },
        {
            id: "hackthehill-info-2027",
            en: [
                "Hack the Hill Info Session",
                "Team formation, tracks and prizes for Hack the Hill. Bring questions.",
                "Hack the Hill banner",
            ],
            fr: [
                "Séance d’info Hack the Hill",
                "Formation d’équipes, volets et prix de Hack the Hill. Apportez vos questions.",
                "Bannière Hack the Hill",
            ],
            type: "academic",
            location: "CRX C140",
            start: at(now, 40),
            hours: 1,
            image: `${SITE}/imgs/Events/hackthehill.webp`,
            capacity: 70,
            regs: 9,
            goLive: null,
            announced: false,
        },
    ];
    return list.map((s, i) => makeEvent(s, now, i));
}

const RES: [string, string, number, string, string, string, string][] = [
    [
        "Computer System Architecture",
        "ITI1100/1500",
        0,
        "textbook",
        "free",
        "academic",
        "https://www.sesa-aegl.ca/en/resources",
    ],
    [
        "Organic Chem Tutor",
        "GNG1105/1505",
        1,
        "video",
        "free",
        "academic",
        "https://www.youtube.com/@TheOrganicChemistryTutor",
    ],
    ["Wizeprep", "GNG1105/1505", 0, "website", "freemium", "academic", "https://www.wizeprep.com"],
    [
        "Calculus ii - Prof Staecker (p1)",
        "MAT1322/1722",
        0,
        "video",
        "free",
        "academic",
        "https://www.youtube.com/results?search_query=staecker+calculus",
    ],
    [
        "Assignment solutions",
        "ITI1100/1500",
        1,
        "blog",
        "free",
        "academic",
        "https://www.sesa-aegl.ca/en/resources",
    ],
    [
        "Data Structures & Algorithms Roadmap",
        "CSI2110/2510",
        1,
        "website",
        "free",
        "academic",
        "https://roadmap.sh/datastructures-and-algorithms",
    ],
    [
        "Wizeprep full course with notes and videos",
        "PHY1321/1721",
        1,
        "website",
        "freemium",
        "academic",
        "https://www.wizeprep.com",
    ],
    [
        "Calculus 2 CS Lesson",
        "MAT1322/1722",
        1,
        "video",
        "free",
        "academic",
        "https://www.youtube.com/results?search_query=calculus+2",
    ],
    [
        "Omid Fatemi: videos of lectures",
        "ITI1100/1500",
        1,
        "video",
        "free",
        "academic",
        "https://www.youtube.com/results?search_query=omid+fatemi",
    ],
    [
        "Primer for Calculus 1",
        "MAT1320/1720",
        3,
        "video",
        "free",
        "academic",
        "https://www.youtube.com/results?search_query=calculus+1+primer",
    ],
    [
        "Introduction to Calculus (1-2)",
        "MAT1322/1722",
        0,
        "video",
        "free",
        "academic",
        "https://www.youtube.com/results?search_query=introduction+to+calculus",
    ],
    ["CSS Tutorial", "SEG2900", 1, "website", "free", "academic", "https://www.w3schools.com/css/"],
    ["Co-op Interview Playbook", "", 1, "article", "free", "career", "https://www.uottawa.ca/coop"],
    [
        "Git & GitHub Crash Course",
        "",
        0,
        "video",
        "free",
        "technical",
        "https://docs.github.com/en/get-started",
    ],
];

function resources(now: Date): Resource[] {
    return RES.map(([title, course, tier, format, pricing, category, source], i) => ({
        id: `res-${slug(title)}`,
        title,
        source,
        tier,
        locale: i % 4 === 1 ? ["en", "fr"] : ["en"],
        accessibility: format === "video" ? ["closed captions [cc]"] : [],
        category,
        course: course || null,
        pricing,
        format,
        createdAt: new Date(now.getTime() - (60 - i) * 86_400_000).toISOString(),
        updatedAt: new Date(now.getTime() - (20 - i) * 86_400_000).toISOString(),
    }));
}

export const GITHUB_SNAPSHOT = {
    pulls: [
        {
            number: 431,
            title: "feat(auth): added auth package",
            user: "8x5y1a",
            state: "open",
            updated: "2026-11-18",
            url: `https://github.com/${GITHUB_REPO}/pull/431`,
        },
        {
            number: 433,
            title: "build(deps): Bump the prod-deps group with 4 updates",
            user: "dependabot",
            state: "merged",
            updated: "2026-11-25",
            url: `https://github.com/${GITHUB_REPO}/pull/433`,
        },
        {
            number: 430,
            title: "Add admin and Better Auth schemas",
            user: "MysteryBlokHed",
            state: "merged",
            updated: "2026-11-17",
            url: `https://github.com/${GITHUB_REPO}/pull/430`,
        },
        {
            number: 429,
            title: "Add contracts for admin page",
            user: "MysteryBlokHed",
            state: "merged",
            updated: "2026-11-17",
            url: `https://github.com/${GITHUB_REPO}/pull/429`,
        },
        {
            number: 424,
            title: "Add admin page skeleton",
            user: "MysteryBlokHed",
            state: "merged",
            updated: "2026-11-14",
            url: `https://github.com/${GITHUB_REPO}/pull/424`,
        },
    ],
    commits: [
        {
            sha: "a1f3c2e",
            message: "Bump the prod-deps group with 4 updates (#433)",
            author: "dependabot",
            date: "2026-11-25",
        },
        {
            sha: "9be41d0",
            message: "Bump the dev-deps group across 1 directory (#432)",
            author: "dependabot",
            date: "2026-11-25",
        },
        {
            sha: "4c7a9f1",
            message: "Add admin and Better Auth schemas (#430)",
            author: "MysteryBlokHed",
            date: "2026-11-17",
        },
        {
            sha: "e02d6b8",
            message: "Add contracts for admin page (#429)",
            author: "MysteryBlokHed",
            date: "2026-11-17",
        },
        {
            sha: "71ad5c3",
            message: "Add admin page skeleton (#424)",
            author: "MysteryBlokHed",
            date: "2026-11-14",
        },
    ],
};

export function seed(now = new Date()): Data {
    const teams: Team[] = TEAMS.map(([key, en, fr, den, dfr]) => ({
        key,
        name: { en, fr },
        description: { en: den, fr: dfr },
        builtIn: true,
    }));
    const members: Member[] = ROSTER.map(([name, teamKey, lead, title, img, li, gh, pf], i) => ({
        id: slug(name),
        name,
        teamKey,
        roleKey: lead ? "lead" : "member",
        title,
        imageUrl: `${IMG}${img}`,
        discordId: teamKey === "advisors" ? null : String(1336793237788295293n + BigInt(i * 7919)),
        email: null,
        linkedinUrl: li ? `https://www.linkedin.com/in/${li}/` : null,
        githubUrl: gh ? `https://github.com/${gh}` : null,
        portfolioUrl: pf ?? null,
        createdAt: new Date(now.getTime() - (200 - i) * 86_400_000).toISOString(),
        retiredAt: null,
    }));
    const ev = events(now);
    const res = resources(now);
    const ago = (h: number) => new Date(now.getTime() - h * 3_600_000).toISOString();
    const pendingEvent = makeEvent(
        {
            id: "git-together-2027",
            en: [
                "Git Together Workshop",
                "Learn branches, pull requests and code review on a real repo. Laptops required.",
                "Git branch diagram on a purple grid",
            ],
            fr: [
                "Atelier Git ensemble",
                "Apprenez les branches, les demandes de fusion et la revue de code sur un vrai dépôt. Ordinateur requis.",
                "Diagramme de branches Git sur une grille violette",
            ],
            type: "workshop",
            location: "STM 117",
            start: at(now, 54),
            hours: 2,
            image: `${SITE}/imgs/Events/chatbots.webp`,
            capacity: 40,
            regs: 0,
            goLive: null,
            announced: false,
        },
        now,
        9,
    );
    const { id: _ignored, ...pendingPayload } = pendingEvent;
    const changeRequests: ChangeRequest[] = [
        {
            id: "cr-git-together",
            entityType: "event",
            operation: "create",
            entityId: null,
            payload: pendingPayload,
            base: null,
            status: "pending",
            requesterId: "yanis-siani",
            reviewerId: null,
            reviewNote: null,
            resolvedAt: null,
            syncFailedAt: null,
            createdAt: ago(20),
            comments: [
                {
                    id: "c1",
                    authorId: "yanis-siani",
                    at: ago(20),
                    text: "Room is booked. Poster draft is in #communications-team.",
                },
                {
                    id: "c2",
                    authorId: "zachary-velker",
                    at: ago(6),
                    text: "Can we shorten the FR description for Instagram?",
                },
            ],
        },
        {
            id: "cr-hth-location",
            entityType: "event",
            operation: "update",
            entityId: "hackthehill-info-2027",
            payload: { location: "STM 117", capacity: 90 },
            base: null,
            status: "pending",
            requesterId: "tony-okereke",
            reviewerId: null,
            reviewNote: null,
            resolvedAt: null,
            syncFailedAt: null,
            createdAt: ago(30),
            comments: [],
        },
        {
            id: "cr-careers-resource",
            entityType: "resource",
            operation: "create",
            entityId: null,
            payload: {
                title: "System Design Primer",
                source: "https://github.com/donnemartin/system-design-primer",
                tier: 0,
                locale: ["en"],
                accessibility: [],
                category: "technical",
                course: null,
                pricing: "free",
                format: "website",
            },
            base: null,
            status: "pending",
            requesterId: "thomas-li",
            reviewerId: null,
            reviewNote: null,
            resolvedAt: null,
            syncFailedAt: null,
            createdAt: ago(44),
            comments: [],
        },
        {
            id: "cr-profile-fatima",
            entityType: "member",
            operation: "update",
            entityId: "fatima-kanj",
            payload: { title: "Design Coordinator", portfolioUrl: "https://example.org/fatima" },
            base: null,
            status: "pending",
            requesterId: "fatima-kanj",
            reviewerId: null,
            reviewNote: null,
            resolvedAt: null,
            syncFailedAt: null,
            createdAt: ago(10),
            comments: [],
        },
        {
            id: "cr-trivia-rejected",
            entityType: "event",
            operation: "create",
            entityId: null,
            payload: {
                ...pendingPayload,
                i18n: {
                    en: { title: "Trivia Night", description: "Trivia.", imageAlt: "Trivia" },
                    fr: { title: "Soirée quiz", description: "Quiz.", imageAlt: "Quiz" },
                },
            },
            base: null,
            status: "rejected",
            requesterId: "yanis-siani",
            reviewerId: "sophia-hopkins",
            reviewNote: "Clashes with the End-of-term Social. Please pick January.",
            resolvedAt: ago(52),
            syncFailedAt: null,
            createdAt: ago(70),
            comments: [],
        },
    ];
    changeRequests.push(
        {
            id: "cr-rust-draft",
            entityType: "event",
            operation: "create",
            entityId: null,
            payload: {
                ...pendingPayload,
                type: "workshop",
                location: "",
                i18n: {
                    en: { title: "Intro to Rust", description: "", imageAlt: "" },
                    fr: { title: "Initiation à Rust", description: "", imageAlt: "" },
                },
            },
            base: null,
            status: "draft",
            requesterId: "yanis-siani",
            reviewerId: null,
            reviewNote: null,
            resolvedAt: null,
            syncFailedAt: null,
            createdAt: ago(3),
            comments: [],
        },
        {
            id: "cr-resume-capacity",
            entityType: "event",
            operation: "update",
            entityId: "resume-night-2026",
            payload: { location: "SITE Atrium" },
            base: null,
            status: "approved",
            requesterId: "yanis-siani",
            reviewerId: "sophia-hopkins",
            reviewNote: null,
            resolvedAt: ago(26),
            syncFailedAt: null,
            createdAt: ago(40),
            comments: [],
        },
        {
            id: "cr-profile-sophia",
            entityType: "member",
            operation: "update",
            entityId: "sophia-hopkins",
            payload: { title: "Communications & Outreach Lead" },
            base: null,
            status: "pending",
            requesterId: "sophia-hopkins",
            reviewerId: null,
            reviewNote: null,
            resolvedAt: null,
            syncFailedAt: null,
            createdAt: ago(5),
            comments: [],
        },
    );
    // Update requests carry the record's values at submit time (conflict check on approve).
    for (const cr of changeRequests) {
        if (cr.operation !== "update" || cr.status !== "pending") continue;
        const target = (
            cr.entityType === "event" ? ev : cr.entityType === "resource" ? res : members
        ).find(x => x.id === cr.entityId);
        if (target) cr.base = project(target as unknown as Record<string, unknown>, cr.payload);
    }
    // Hack the Hill capacity changed after Tony submitted: approving shows "Conflict".
    const hth = changeRequests.find(c => c.id === "cr-hth-location");
    if (hth?.base) hth.base.capacity = 60;
    const audit: AuditEntry[] = (
        [
            [
                2,
                "rayen-ben-tamarzizt",
                "permission.grant",
                "memberPermission",
                "zachary-velker",
                "Schedule announcements → Zachary Velker",
            ],
            [
                6,
                "zachary-velker",
                "changeRequest.comment",
                "changeRequest",
                "cr-git-together",
                "Git Together Workshop",
            ],
            [
                10,
                "fatima-kanj",
                "changeRequest.create",
                "changeRequest",
                "cr-profile-fatima",
                "Profile · Fatima Kanj",
            ],
            [
                20,
                "yanis-siani",
                "changeRequest.create",
                "changeRequest",
                "cr-git-together",
                "Git Together Workshop",
            ],
            [
                30,
                "tony-okereke",
                "changeRequest.create",
                "changeRequest",
                "cr-hth-location",
                "Hack the Hill Info Session",
            ],
            [
                44,
                "thomas-li",
                "changeRequest.create",
                "changeRequest",
                "cr-careers-resource",
                "System Design Primer",
            ],
            [
                52,
                "sophia-hopkins",
                "changeRequest.reject",
                "changeRequest",
                "cr-trivia-rejected",
                "Trivia Night",
            ],
            [
                60,
                "sophia-hopkins",
                "event.announce",
                "event",
                "resume-night-2026",
                "Resume Review Night",
            ],
            [
                76,
                "kouakou-jedidiah-ange-emmanuel",
                "resource.update",
                "resource",
                "res-css-tutorial",
                "CSS Tutorial",
            ],
            [96, null, "event.announce", "event", "term-social-2026", "End-of-term Social"],
            [
                120,
                "mehdi-semmar",
                "event.updateLocation",
                "event",
                "hackthehill-info-2027",
                "Hack the Hill Info Session",
            ],
            [
                150,
                "adam-thompson-sharpe",
                "member.update",
                "member",
                "evence-batobo",
                "Évence Batobo",
            ],
            [
                200,
                "vinusha-uthayakumar",
                "event.create",
                "event",
                "hackthehill-info-2027",
                "Hack the Hill Info Session",
            ],
        ] as const
    ).map(([h, actorId, action, entityType, entityId, label], i) => ({
        id: `a${i}`,
        createdAt: ago(h),
        actorId,
        action,
        entityType,
        entityId,
        label,
        discordDeliveredAt: h < 3 ? null : ago(h - 0.01),
    }));
    const logins: Data["logins"] = {};
    for (const m of members) logins[m.id] = { previous: ago(72), current: ago(72) };
    const layouts: Data["layouts"] = {};
    for (const m of members) layouts[m.id] = defaultLayout(m.teamKey);
    return {
        version: 2,
        teams,
        members,
        events: ev,
        resources: res,
        changeRequests,
        grants: [
            {
                memberId: "zachary-velker",
                action: "event.announce",
                grantedById: "rayen-ben-tamarzizt",
                grantedAt: ago(2),
            },
        ],
        audit,
        integrations: {
            discord: {
                connected: true,
                server: "SESA Team",
                announceChannel: "announcements",
                auditChannel: "co-directors-log",
                syncEvents: true,
                syncMembers: true,
                mirrorAudit: true,
            },
            github: { repo: GITHUB_REPO, syncedAt: null },
        },
        layouts,
        logins,
    };
}
