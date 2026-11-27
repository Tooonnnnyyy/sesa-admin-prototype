"use client";
/**
 * [INPUT]: depends on useStore from @/lib/store; Avatar/Btn from @/components/ui.
 * [OUTPUT]: Login: one-tap "Continue with Discord", then an account chooser.
 * [POS]: the signed-out screen. Upstream logs in with Discord (Better Auth, members.discord_id);
 *        the chooser stands in for Discord's account picker so reviewers can try every role.
 * [PROTOCOL]: Update this header on change, then check CLAUDE.md
 */
import { Moon, Sun } from "lucide-react";
import { useState } from "react";
import { Avatar, Btn } from "@/components/ui";
import { useStore } from "@/lib/store";

const PERSONAS = [
    "rayen-ben-tamarzizt",
    "sophia-hopkins",
    "zachary-velker",
    "mehdi-semmar",
    "yanis-siani",
    "kouakou-jedidiah-ange-emmanuel",
    "thomas-li",
    "adam-thompson-sharpe",
    "fatima-kanj",
];

export function Login() {
    const { t, data, signIn, prefs, setLocale, setTheme } = useStore();
    const [choose, setChoose] = useState(false);
    const people = PERSONAS.map(id => data.members.find(m => m.id === id)).filter(m => !!m);
    const teamName = (key: string) =>
        data.teams.find(x => x.key === key)?.name[prefs.locale] ?? key;
    return (
        <div className="login">
            <div className="login-tools">
                <button
                    type="button"
                    className="pill-btn"
                    onClick={() => setLocale(prefs.locale === "en" ? "fr" : "en")}
                    aria-label={t("language")}
                >
                    <span className={prefs.locale === "en" ? "on" : ""}>EN</span>
                    <span className={prefs.locale === "fr" ? "on" : ""}>FR</span>
                </button>
                <button
                    type="button"
                    className="icon-btn"
                    aria-label={t("theme")}
                    onClick={() => setTheme(prefs.theme === "dark" ? "light" : "dark")}
                >
                    {prefs.theme === "dark" ? <Moon size={15} /> : <Sun size={15} />}
                </button>
            </div>
            <div className="login-card">
                <img src="/sesa-logo.svg" width="40" height="40" alt="SESA" />
                <h1>{t("signIn")}</h1>
                {!choose ? (
                    <Btn variant="primary" className="discord-btn" onClick={() => setChoose(true)}>
                        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
                            <path
                                fill="currentColor"
                                d="M20.3 4.4A19.6 19.6 0 0 0 15.4 3l-.6 1.3a18 18 0 0 0-5.6 0L8.6 3a19.5 19.5 0 0 0-4.9 1.5C.6 9.1-.3 13.6.1 18a19.7 19.7 0 0 0 6 3l1.3-2.1a12.8 12.8 0 0 1-2-1l.5-.4a14 14 0 0 0 12.2 0l.5.4-2 1 1.3 2.1a19.6 19.6 0 0 0 6-3c.5-5.1-.8-9.6-3.6-13.6ZM8 15.3c-1.2 0-2.2-1.1-2.2-2.4S6.8 10.5 8 10.5s2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Z"
                            />
                        </svg>
                        {t("continueDiscord")}
                    </Btn>
                ) : (
                    <>
                        <h2>{t("chooseAccount")}</h2>
                        <ul className="persona-list">
                            {people.map(m => (
                                <li key={m.id}>
                                    <button type="button" onClick={() => signIn(m.id)}>
                                        <Avatar src={m.imageUrl} name={m.name} size={30} />
                                        <span>
                                            <strong>{m.name}</strong>
                                            <small>
                                                {m.title} · {teamName(m.teamKey)}
                                            </small>
                                        </span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </div>
        </div>
    );
}
