"use client";

import { useSyncExternalStore, useState, type ReactNode } from "react";
import {
  GENDER_LABEL,
  ageInBangkok,
  birthDayInfo,
  dailyFortune,
  luckyNumberInfo,
  naksatraByYear,
  naksatraCompatibility,
  signCompatibility,
  thaiSignByDate,
  dayLord,
  wednesdayVariant,
  LEVEL_LABEL,
  type BirthProfile,
  type Gender,
} from "@/lib/fortune";
import { chineseAlmanac } from "@/lib/almanac";

const STORE_KEY = "turboztarot:fortune-profile";

function bangkokToday(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function thaiLongDate(key: string): string {
  const [y, m, d] = key.split("-");
  return new Intl.DateTimeFormat("th-TH", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(Date.UTC(Number(y), Number(m) - 1, Number(d))));
}

const TABS = [
  { id: "basic", label: "พื้นฐาน" },
  { id: "today", label: "ตรวจวันนี้" },
  { id: "pair", label: "ความเข้ากัน" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function Stars({ n }: { n: number }) {
  return (
    <span aria-label={`ระดับ ${n} จาก 5`} className="ft-stars">
      {"★".repeat(n)}
      {"☆".repeat(5 - n)}
    </span>
  );
}

function SegBar({ n, tone }: { n: number; tone: string }) {
  return (
    <span className="ft-segbar" aria-label={`${n}/5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`ft-seg ${i <= n ? `is-on ${tone}` : ""}`} />
      ))}
    </span>
  );
}

function Chip({ label, children, tone }: { label: string; children: ReactNode; tone: string }) {
  return (
    <div className={`ft-chip ft-chip--${tone}`}>
      <span className="ft-chip__label">{label}</span>
      <span>{children}</span>
    </div>
  );
}

const STORE_EVT = "turboztarot:fortune-profile";
function subscribe(cb: () => void) {
  const off = () => cb();
  window.addEventListener("storage", off); // other tabs
  window.addEventListener(STORE_EVT, off); // same tab
  return () => {
    window.removeEventListener("storage", off);
    window.removeEventListener(STORE_EVT, off);
  };
}
function readProfileRaw(): string | null {
  try {
    return localStorage.getItem(STORE_KEY);
  } catch {
    return null; // private mode
  }
}

export default function FortuneCard() {
  // localStorage as the external store: null on the server (SSR renders the
  // form), real profile on the client's first render. save/reset mutate the
  // store and dispatch an event so the snapshot re-reads.
  const raw = useSyncExternalStore(subscribe, readProfileRaw, () => null);
  const profile = raw ? (JSON.parse(raw) as BirthProfile) : null;
  const [tab, setTab] = useState<TabId>("basic");
  const [error, setError] = useState("");
  const [date, setDate] = useState("");
  const [gender, setGender] = useState<Gender>("f");
  const [time, setTime] = useState("");
  const [today] = useState(bangkokToday);

  function save(p: BirthProfile) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(p));
    } catch {
      /* ephemeral session only */
    }
    window.dispatchEvent(new Event(STORE_EVT));
  }

  function reset() {
    try {
      localStorage.removeItem(STORE_KEY);
    } catch {}
    window.dispatchEvent(new Event(STORE_EVT));
  }

  if (!profile) {
    return (
      <form
        className="ft-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!date) return setError("กรุณากรอกวันเกิด");
          if (date > today) return setError("วันเกิดต้องไม่เกินวันนี้");
          setError("");
          save(time ? { date, gender, time } : { date, gender });
        }}
      >
        <p className="ft-form__hint">กรอกข้อมูลวันเกิดเพื่อดูดวงพื้นฐาน ดวงวันนี้ และความเข้ากัน</p>
        <label className="ft-field">
          <span>วันเกิด</span>
          <input
            type="date"
            required
            max={today}
            value={date}
            aria-invalid={!!error}
            onChange={(e) => {
              setDate(e.target.value);
              setError("");
            }}
          />
        </label>
        {error && (
          <p className="ft-form__error" role="alert">
            {error}
          </p>
        )}
        {date && (wednesdayVariant(date) !== null || dayLord(date) === "พฤหัสบดี") && (
          <label className="ft-field">
            <span>เวลาเกิด (พุธ 18:00+ หรือพฤหัสเช้าก่อน 06:00 = พุธกลางคืน)</span>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </label>
        )}
        <label className="ft-field">
          <span>เพศ</span>
          <select value={gender} onChange={(e) => setGender(e.target.value as Gender)}>
            <option value="f">หญิง</option>
            <option value="m">ชาย</option>
          </select>
        </label>
        <button type="submit" className="btn btn--gold">
          ดูดวง
        </button>
      </form>
    );
  }

  const sign = thaiSignByDate(profile.date);
  const nak = naksatraByYear(profile.date);
  const day = birthDayInfo(profile.date);
  const lucky = luckyNumberInfo(profile.date);
  const wedVariant = wednesdayVariant(profile.date, profile.time);
  const daily = dailyFortune(sign.index, today, profile.date, profile.time);
  const almanac = chineseAlmanac(today);
  const compat = signCompatibility(sign.index);
  const nLuck = naksatraCompatibility(nak.index);

  return (
    <div className="ft">
      <div className="ft-bar">
        <span className="ft-bar__date">
          {thaiLongDate(profile.date)} · {ageInBangkok(profile.date, today)} ปี · {GENDER_LABEL[profile.gender]}
        </span>
        <button className="ft-bar__reset" onClick={reset}>
          เปลี่ยนข้อมูล
        </button>
      </div>

      <div
        className="ft-tabs"
        role="tablist"
        aria-label="หมวดดวง"
        onKeyDown={(e) => {
          const i = TABS.findIndex((t) => t.id === tab);
          const next =
            e.key === "ArrowRight" ? (i + 1) % TABS.length
            : e.key === "ArrowLeft" ? (i - 1 + TABS.length) % TABS.length
            : -1;
          if (next < 0) return;
          e.preventDefault();
          setTab(TABS[next].id);
          (e.currentTarget.querySelectorAll('[role="tab"]')[next] as HTMLButtonElement).focus();
        }}
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            tabIndex={tab === t.id ? 0 : -1}
            className={`ft-tab ${tab === t.id ? "is-on" : ""}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "basic" && (
        <div className="ft-grid">
          <article className="ft-card">
            <header className="ft-card__head">
              <span className="ft-glyph">{sign.glyph}</span>
              <div>
                <h3>{sign.name}</h3>
                <p className="ft-card__sub">{sign.latin} · {sign.range}</p>
              </div>
              <span className="ft-badge">{sign.element}</span>
            </header>
            <p>{sign.desc}</p>
            <Chip label="จุดเด่น" tone="good">{sign.strength}</Chip>
            <Chip label="จุดอ่อน" tone="warn">{sign.weakness}</Chip>
          </article>

          <article className="ft-card">
            <header className="ft-card__head">
              <span className="ft-glyph ft-glyph--gold">{nak.item.char}</span>
              <div>
                <h3>ปี{nak.item.name}</h3>
                <p className="ft-card__sub">นักษัตรจีน {profile.date.slice(0, 4)}</p>
              </div>
            </header>
            <p>{nak.text}</p>
          </article>

          <article className="ft-card">
            <header className="ft-card__head">
              <span className="ft-glyph ft-glyph--green">☀</span>
              <div>
                <h3>{day.name}</h3>
                <p className="ft-card__sub">
                  {wedVariant === "night" ? "พุธกลางคืน (ราหู) · " : ""}
                  {day.planet}
                </p>
              </div>
              <span className="ft-badge">{day.color}</span>
            </header>
            <p>{day.text}</p>
            {wedVariant && (
              <Chip
                label="เกิดวันพุธ"
                tone="neutral"
              >
                {wedVariant === "night" ? "พุธกลางคืน" : "พุธกลางวัน"}
              </Chip>
            )}
          </article>

          <article className="ft-card">
            <header className="ft-card__head">
              <span className="ft-glyph ft-glyph--purple ft-glyph--num">{lucky.number}</span>
              <div>
                <h3>{lucky.title}</h3>
                <p className="ft-card__sub">จากวันเกิดของคุณ</p>
              </div>
            </header>
            <p>{lucky.text}</p>
          </article>
        </div>
      )}

      {tab === "today" && (
        <div className="ft-today">
          <div className="ft-today__main">
          <div className="ft-overall">
            <div className="ft-gauge">
              <span className="ft-gauge__num">{daily.overall}</span>
              <span>/ 5</span>
            </div>
            <div>
              <h3>ภาพรวมวันนี้</h3>
              <Stars n={daily.overall} />
              <p>{`ตามทักษาวันนี้ ความรักระดับ${LEVEL_LABEL[daily.love]} การงานระดับ${LEVEL_LABEL[daily.work]} การเงินระดับ${LEVEL_LABEL[daily.money]} และสุขภาพระดับ${LEVEL_LABEL[daily.health]}`}</p>
              <div className="ft-chips">
                <Chip label="ระดับ" tone="neutral">{daily.overallLabel}</Chip>
                <Chip label="เลขนำโชค" tone="neutral">{daily.luckyNumbers.join(" · ")}</Chip>
                <Chip label="วันนี้" tone="neutral">{thaiLongDate(today)}</Chip>
              </div>
              <div className="ft-chips">
                <Chip label="จันทรคติจีน" tone="neutral">
                  {almanac.lunarLabel} · วัน{almanac.dayZodiac} ({almanac.dayAnimal})
                </Chip>
                <Chip label="ฤกษ์ของวัน" tone={almanac.isLuckyDay ? "good" : "warn"}>
                  {almanac.isLuckyDay ? "วันดี" : "วันธรรมดา"} ({almanac.god.th}) · {almanac.officer.th} ({almanac.officer.name})
                </Chip>
                <Chip label="ธาตุวัน" tone="neutral">
                  {almanac.dayStem}{almanac.dayBranch} · ธาตุ{almanac.dayElement}
                  {almanac.dayPolarity}
                </Chip>
              </div>
            </div>
          </div>

          <div className="ft-grid ft-grid--2">
            <article className="ft-card">
              <h4>ความรัก</h4>
              <SegBar n={daily.love} tone="seg--green" />
              <p>{daily.loveText}</p>
            </article>
            <article className="ft-card">
              <h4>การงาน</h4>
              <SegBar n={daily.work} tone="seg--amber" />
              <p>{daily.workText}</p>
            </article>
            <article className="ft-card">
              <h4>การเงิน</h4>
              <SegBar n={daily.money} tone="seg--amber" />
              <p>{daily.moneyText}</p>
            </article>
            <article className="ft-card">
              <h4>สุขภาพ</h4>
              <SegBar n={daily.health} tone="seg--amber" />
              <p>{daily.healthText}</p>
            </article>
          </div>
          </div>

          <aside className="ft-side">
            <h3>เสริมดวงวันนี้</h3>
            <div className="ft-side__big">{daily.luckyNumbers.join(" · ")}</div>
            <p className="ft-side__cap">เลขมงคลประจำวันนี้</p>
            <Chip label="สีเด่นวันนี้" tone="neutral">{daily.mainColor}</Chip>
            <Chip label="สีเน้นงาน/ความมั่นใจ" tone="neutral">{daily.workColor}</Chip>
            <Chip label="สีเน้นเงิน/ความมั่นคง" tone="neutral">{daily.moneyColor}</Chip>
            <Chip label="สีที่ควรเลี่ยง" tone="bad">{daily.avoidColors.join(" · ")}</Chip>
            <Chip label="ทิศมงคล (เสริมบารมี)" tone="good">{almanac.luckyDirection}</Chip>
            <Chip label="ทิศซัวะ (ควรเลี่ยง)" tone="bad">{almanac.sha}</Chip>
            <p className="ft-side__note">สูตรเฉพาะบุคคลจากวันเกิดของคุณ · ดวงประจำวัน {thaiLongDate(today)}</p>
          </aside>
        </div>
      )}

      {tab === "pair" && (
        <div className="ft-pair">
          <article className="ft-card">
            <h3>{sign.name} เข้ากับใคร</h3>
            <h4 className="ft-sub ft-sub--good">เข้ากันได้ดีที่สุด</h4>
            <div className="ft-chips">{compat.best.map((s) => <Chip key={s.index} label={s.glyph} tone="good">{s.name}</Chip>)}</div>
            <h4 className="ft-sub ft-sub--bad">ต้องระวัง</h4>
            <div className="ft-chips">{compat.caution.map((s) => <Chip key={s.index} label={s.glyph} tone="bad">{s.name}</Chip>)}</div>
          </article>

          <article className="ft-card">
            <h3>นักษัตรสัมพันธ์ของปี{nak.item.name}</h3>
            <h4 className="ft-sub ft-sub--good">เข้ากันได้ดีที่สุด</h4>
            <div className="ft-chips">{nLuck.best.map((s) => <Chip key={s.name} label={s.char} tone="good">{s.name}</Chip>)}</div>
            <h4 className="ft-sub ft-sub--bad">ต้องระวัง</h4>
            <div className="ft-chips">{nLuck.caution.map((s) => <Chip key={s.name} label={s.char} tone="bad">{s.name}</Chip>)}</div>
            <p className="ft-side__note">ความเข้ากันตามนักษัตรจีนของคุณ เกิดปี {profile.date.slice(0, 4)}</p>
          </article>
        </div>
      )}
    </div>
  );
}
