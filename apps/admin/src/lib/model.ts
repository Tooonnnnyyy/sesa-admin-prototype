export type Kind = "events" | "resources" | "members";
export type DemoRecord = {
    id: string;
    kind: Kind;
    fields: Record<string, string>;
    retiredAt: string | null;
};
export type Store = { version: 1; records: DemoRecord[] };
export const STORAGE_KEY = "sesa-admin-demo-v1";
export const TEAM_KEYS = [
    "codirectors",
    "partnerships",
    "logistics",
    "communications",
    "development",
    "academics",
    "advisors",
] as const;
export const LABELS: Record<Kind, string> = {
    events: "Events",
    resources: "Resources",
    members: "Team members",
};
export const SINGULAR: Record<Kind, string> = {
    events: "event",
    resources: "resource",
    members: "team member",
};
export const FIELD_KEYS: Record<Kind, string[]> = {
    events: [
        "startTime",
        "endTime",
        "type",
        "location",
        "titleEn",
        "descriptionEn",
        "imageAltEn",
        "titleFr",
        "descriptionFr",
        "imageAltFr",
        "imageUrl",
        "detailsUrl",
        "registrationUrl",
    ],
    resources: [
        "title",
        "source",
        "tier",
        "locale",
        "accessibility",
        "category",
        "course",
        "pricing",
        "format",
    ],
    members: [
        "name",
        "teamKey",
        "roleKey",
        "imageUrl",
        "email",
        "linkedinUrl",
        "githubUrl",
        "portfolioUrl",
    ],
};

export function blankRecord(kind: Kind, id: string): DemoRecord {
    const fields = Object.fromEntries(FIELD_KEYS[kind].map(key => [key, ""]));
    if (kind === "events") fields.type = "Workshop";
    if (kind === "resources")
        Object.assign(fields, {
            tier: "0",
            locale: "en",
            accessibility: "public",
            category: "academic",
            pricing: "free",
            format: "article",
        });
    if (kind === "members") Object.assign(fields, { teamKey: "development", roleKey: "member" });
    return { id, kind, fields, retiredAt: null };
}

export function safeUrl(value: string, image = false): boolean {
    if (image && /^\/(?!\/)[^\s]*$/.test(value)) return true;
    try {
        return ["https:", "http:"].includes(new URL(value).protocol);
    } catch {
        return false;
    }
}

export function validate(record: DemoRecord, others: DemoRecord[] = []): Record<string, string> {
    const f = record.fields;
    const errors: Record<string, string> = {};
    const required = (keys: string[]) => {
        for (const key of keys) if (!f[key]?.trim()) errors[key] = "This field is required.";
    };
    const url = (key: string, image = false) => {
        if (f[key]?.trim() && !safeUrl(f[key].trim(), image))
            errors[key] = image
                ? "Use an http(s) URL or a local /image path."
                : "Use a complete http(s) URL.";
    };
    if (record.kind === "events") {
        required(FIELD_KEYS.events.filter(k => k !== "registrationUrl"));
        for (const key of ["startTime", "endTime"]) {
            if (f[key] && !Number.isFinite(Date.parse(f[key])))
                errors[key] = "Enter a valid date and time.";
        }
        if (f.startTime && f.endTime && Date.parse(f.endTime) <= Date.parse(f.startTime))
            errors.endTime = "End time must be after start time.";
        url("imageUrl", true);
        url("detailsUrl");
        url("registrationUrl");
    } else if (record.kind === "resources") {
        required(FIELD_KEYS.resources.filter(k => k !== "course"));
        url("source");
        if (!/^[0-6]$/.test(f.tier ?? "")) errors.tier = "Select a tier from S to F.";
        const locales = (f.locale ?? "").split(",").filter(Boolean);
        if (!locales.length || locales.some(l => !["en", "fr"].includes(l)))
            errors.locale = "Select English, French, or both.";
    } else {
        required(["name", "teamKey", "roleKey", "imageUrl"]);
        if (!TEAM_KEYS.includes(f.teamKey as (typeof TEAM_KEYS)[number]))
            errors.teamKey = "Select a team.";
        if (!["lead", "member"].includes(f.roleKey ?? "")) errors.roleKey = "Select a public role.";
        url("imageUrl", true);
        url("linkedinUrl");
        url("githubUrl");
        url("portfolioUrl");
        if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim()))
            errors.email = "Enter a valid email address.";
        const email = f.email?.trim().toLowerCase();
        if (
            email &&
            others.some(
                r =>
                    r.kind === "members" &&
                    r.id !== record.id &&
                    r.fields.email?.trim().toLowerCase() === email,
            )
        )
            errors.email = "Another demo profile uses this email.";
    }
    return errors;
}

export function recordTitle(record: DemoRecord): string {
    return (
        record.fields.titleEn ||
        record.fields.title ||
        record.fields.name ||
        `Untitled ${SINGULAR[record.kind]}`
    );
}

export function eventStatus(record: DemoRecord, now = Date.now()): "Upcoming" | "Past" {
    return Date.parse(record.fields.endTime ?? "") >= now ? "Upcoming" : "Past";
}

export function filterRecords(
    records: DemoRecord[],
    kind: Kind,
    query: string,
    filter: string,
    sort = "default",
    now = Date.now(),
): DemoRecord[] {
    const terms = query.trim().toLowerCase();
    const rows = records
        .filter(
            r => r.kind === kind && Object.values(r.fields).join(" ").toLowerCase().includes(terms),
        )
        .filter(r => {
            if (filter === "all") return true;
            if (kind === "events") return eventStatus(r, now).toLowerCase() === filter;
            if (kind === "members") return filter === "retired" ? !!r.retiredAt : !r.retiredAt;
            return r.fields.category === filter;
        });
    return rows.sort((a, b) =>
        sort === "az"
            ? recordTitle(a).localeCompare(recordTitle(b))
            : sort === "za"
              ? recordTitle(b).localeCompare(recordTitle(a))
              : kind === "events"
                ? Date.parse(a.fields.startTime ?? "") - Date.parse(b.fields.startTime ?? "")
                : kind === "resources"
                  ? Number(a.fields.tier) - Number(b.fields.tier)
                  : recordTitle(a).localeCompare(recordTitle(b)),
    );
}

// Only this adapter is persisted. Never store credentials or production profiles here.
export function encodeStore(records: DemoRecord[]): string {
    return JSON.stringify({ version: 1, records } satisfies Store);
}

export function decodeStore(raw: string): Store {
    const value: unknown = JSON.parse(raw);
    if (
        !value ||
        typeof value !== "object" ||
        !("version" in value) ||
        value.version !== 1 ||
        !("records" in value) ||
        !Array.isArray(value.records) ||
        value.records.length > 2000
    )
        throw new Error("Unsupported demo data. Existing browser data was preserved.");
    const ids = new Set<string>();
    for (const r of value.records) {
        if (
            !r ||
            typeof r.id !== "string" ||
            ids.has(r.id) ||
            !["events", "resources", "members"].includes(r.kind) ||
            !r.fields ||
            typeof r.fields !== "object" ||
            Array.isArray(r.fields) ||
            Object.values(r.fields).some(v => typeof v !== "string") ||
            !(
                r.retiredAt === null ||
                (typeof r.retiredAt === "string" && Number.isFinite(Date.parse(r.retiredAt)))
            ) ||
            Object.keys(validate(r)).length
        )
            throw new Error("Invalid demo data. Existing browser data was preserved.");
        ids.add(r.id);
    }
    return value as Store;
}

function localTime(date: Date): string {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}T${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function fixtures(now = new Date()): DemoRecord[] {
    const titles = [
        "Build Night",
        "Industry Connect",
        "End-of-term Social",
        "Git Together",
        "Portfolio Workshop",
    ];
    const fr = [
        "Soirée de création",
        "Rencontre avec l’industrie",
        "Soirée de fin de session",
        "Atelier Git",
        "Atelier portfolio",
    ];
    const events = titles.map((title, i) => {
        const record = blankRecord("events", `demo-event-${i}`);
        const start = new Date(now);
        start.setDate(start.getDate() + ([7, 12, 20, -5, -15][i] ?? 7));
        start.setHours(18, 0, 0, 0);
        const end = new Date(start);
        end.setHours(20);
        Object.assign(record.fields, {
            titleEn: title,
            titleFr: fr[i],
            descriptionEn:
                "Bring a project, meet other builders, and learn something new together. Open to all experience levels. Synthetic review content.",
            descriptionFr:
                "Apportez un projet, rencontrez d’autres étudiants et apprenez ensemble. Tous les niveaux sont les bienvenus. Contenu de démonstration.",
            imageAltEn: "Abstract purple grid and SESA terminal mark",
            imageAltFr: "Grille violette abstraite et symbole de terminal SESA",
            startTime: localTime(start),
            endTime: localTime(end),
            type: ["Workshop", "Networking", "Social", "Workshop", "Workshop"][i],
            location: i === 1 ? "SITE atrium" : "STEM 117",
            imageUrl: "/demo-event.svg",
            detailsUrl: "https://example.org/sesa-demo",
            registrationUrl: "",
        });
        return record;
    });
    const resources = [
        "Getting started with Git",
        "Interview practice guide",
        "Calculus study companion",
        "Accessible web checklist",
        "Student project starter",
        "Co-op planning toolkit",
    ].map((title, i) => {
        const record = blankRecord("resources", `demo-resource-${i}`);
        Object.assign(record.fields, {
            title,
            source: "https://example.org/learning",
            tier: String(i % 3),
            locale: i % 2 ? "en,fr" : "en",
            category: i === 1 || i === 5 ? "career" : "academic",
            course: i === 2 ? "MAT1320" : "",
        });
        return record;
    });
    const members = ["Alex Morgan", "Casey Lee", "Jordan Taylor", "Sam Rivera"].map((name, i) => {
        const record = blankRecord("members", `demo-member-${i}`);
        Object.assign(record.fields, {
            name,
            teamKey: ["development", "communications", "academics", "logistics"][i],
            roleKey: i === 0 ? "lead" : "member",
            imageUrl: "/demo-member.svg",
            email: `demo${i}@example.org`,
        });
        return record;
    });
    return [...events, ...resources, ...members];
}
