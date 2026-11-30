#!/usr/bin/env python3
"""รายงานดวงชะตาไทย — engine เดียว: xalen (ห้าม swisseph/astronomy-engine)

ใช้:
  python3 scripts/birth_chart.py --date 1993-01-01 --time 17:00 --name สมชาย
  python3 scripts/birth_chart.py --date 1993-01-01          # ไม่มีเวลาเกิด → ราศีอาทิตย์+ธาตุ+เลขชะตาอย่างเดียว
  python3 scripts/birth_chart.py --date 1993-01-01 --time 17:00 --lat 18.7883 --lon 98.9853
"""
from __future__ import annotations

import argparse
import importlib.metadata
import sys
from datetime import datetime, timedelta

from typing import Any

try:
    import xalen as _xalen
except ImportError:
    print("ต้องติดตั้ง xalen ก่อน: uv pip install xalen", file=sys.stderr)
    sys.exit(1)
# xalen ไม่มี py.typed — ทำเป็น Any ปิด pyright attribute error (runtime ทำงานแล้ว ตรวจกับ 0.7.0)
xalen: Any = _xalen

TZ_OFFSET_H = 7.0  # ICT (ไทยไม่มี DST) — shortcut: fix offset, upgrade: zoneinfo ถ้ารองรับเขตเวลาอื่น
BKK = (13.7563, 100.5018)

# body id ใน xalen (ระวัง: Mars=4, Venus=3 — ไม่ตามลำดับไทย)
BODIES = [
    (0, "อาทิตย์"), (1, "จันทร์"), (2, "พุธ"), (3, "ศุกร์"), (4, "อังคาร"),
    (5, "พฤหัส"), (6, "เสาร์"), (9, "ราหู"), (13, "เกตุ"),
]
SIGNS = ["เมษ", "พฤษภ", "เมถุน", "กรกฎ", "สิงห์", "กันย",
         "ตุลย์", "พิจิก", "ธนู", "มังกร", "กุมภ์", "มีน"]
ELEMENTS = ["ไฟ", "ดิน", "ลม", "น้ำ", "ไฟ", "ดิน",
            "ลม", "น้ำ", "ไฟ", "ดิน", "ลม", "น้ำ"]
# ลำดับอัฏฐเคราะห์สำหรับวางทักษา (เสาร์ก่อนพฤหัส, ราหูก่อนศุกร์)
ATTHA = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "เสาร์", "พฤหัส", "ราหู", "ศุกร์"]
TAKSA = ["บริวาร", "อายุ", "เดช", "ศรี", "มูละ", "อุตสาหะ", "มนตรี", "กาลกิณี"]
WEEKDAY_TH = ["จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์", "อาทิตย์"]  # 0=จันทร์ (int(jd)%7)
# ดาวประจำวันเกิด (0=จันทร์) — วันไทยเริ่ม 06.00 น.
DAY_STAR = {0: "จันทร์", 1: "อังคาร", 2: "พุธ", 3: "พฤหัส", 4: "ศุกร์", 5: "เสาร์", 6: "อาทิตย์"}


def sign_of(lon: float) -> int:
    """ดัชนีราศี 0..11 จากมุมสุริยวิถี 0..360 (ตรวจแบบกลไก: ช่วง 30°)"""
    return int(lon % 360 // 30) % 12


def fmt_deg(lon: float) -> str:
    i = sign_of(lon)
    d = lon - i * 30
    deg, min_ = int(d), int(round((d - int(d)) * 60))
    if min_ == 60:
        deg, min_ = deg + 1, 0
    return f"{SIGNS[i]} {deg}°{min_:02d}′"


def thai_weekday(y: int, m: int, d: int) -> int:
    """0=จันทร์..6=อาทิตย์ จาก xalen (ไม่พึ่ง datetime.weekday)"""
    return int(xalen.julian_day(y, m, d, 12.0)) % 7


def day_star_for(thai_date: datetime, local_hour: float | None):
    """คืน (wd, ดาวประจำวัน, หมายเหตุพุธกลางคืน) — วันไทยเริ่ม 06.00 น., พุธ 18:00–05:59 = ราหู"""
    wd = thai_weekday(thai_date.year, thai_date.month, thai_date.day)
    star = DAY_STAR[wd]
    note = None
    is_night = local_hour is not None and (local_hour >= 18 or local_hour < 6)
    if wd == 2:
        if is_night:
            star, note = "ราหู", "พุธกลางคืน (หลัง 18.00) → ดาวประจำวันคือพระราหู"
        elif local_hour is None:
            note = "เกิดวันพุธแต่ไม่มีเวลาเกิด — ถ้าเกิดหลัง 18.00 น. ดาวประจำวันคือพระราหู (ไม่ใช่พระพุธ)"
    return wd, star, note


def taksa_from(day_star: str) -> list[tuple[str, str]]:
    start = ATTHA.index(day_star)
    return [(ATTHA[(start + i) % 8], TAKSA[i]) for i in range(8)]


def selfcheck() -> None:
    """assert-based check — รันทุกครั้งที่เรียก (ค่า sanity ตรวจกับ xalen 0.7.0 แล้ว)"""
    jd = xalen.julian_day(1993, 1, 1, 10.0)  # 1993-01-01 17:00 ICT
    fc = xalen.full_chart(jd, *BKK, ayanamsa=0)
    assert abs(fc["ascendant"] - 87.84705990220196) < 1e-4, f"asc sanity fail: {fc['ascendant']}"
    assert abs((fc["ascendant"] - fc["ayanamsa_deg"]) % 360 - 64.08) < 0.1  # Nirayana ≈ พฤษภ 4°
    assert xalen.life_path(1990, 3, 15) == 1
    assert abs((xalen.planet_longitude(jd, 13) - xalen.planet_longitude(jd, 9)) % 360 - 180.0) < 1e-6  # เกตุ=ราหู+180
    assert len(xalen.houses(jd, *BKK, system=0)["cusps"]) == 12  # whole sign 12 cusp
    assert abs(xalen.planet_longitude(2451545.0, 0) - 280.369) < 0.1  # Sun J2000 tropical


def main() -> None:
    p = argparse.ArgumentParser(description="รายงานดวงชะตาไทย (xalen)")
    p.add_argument("--date", required=True, help="วันเกิด YYYY-MM-DD")
    p.add_argument("--time", help="เวลาเกิด HH:MM (ICT); ระบุไม่ได้อ้างลัคนา/บ้าน/ทักษาละเอียด")
    p.add_argument("--lat", type=float, help="ละติจูดสถานที่เกิด (ค่าเริ่มต้น: กรุงเทพฯ)")
    p.add_argument("--lon", type=float, help="ลองจิจูดสถานที่เกิด")
    p.add_argument("--name", help="ชื่อเจ้าชะตา")
    a = p.parse_args()

    try:
        bdate = datetime.strptime(a.date, "%Y-%m-%d")
    except ValueError:
        sys.exit(f"รูปแบบ --date ไม่ถูกต้อง: {a.date} (ต้องใช้ YYYY-MM-DD)")
    local_hour = None
    if a.time:
        try:
            t = datetime.strptime(a.time, "%H:%M")
        except ValueError:
            sys.exit(f"รูปแบบ --time ไม่ถูกต้อง: {a.time} (ต้องใช้ HH:MM)")
        local_hour = t.hour + t.minute / 60

    selfcheck()

    if a.lat is not None and a.lon is not None:
        lat, lon, place = a.lat, a.lon, f"({a.lat:g}, {a.lon:g})"
    else:
        lat, lon, place = BKK[0], BKK[1], "กรุงเทพฯ (ค่าเริ่มต้น — ความแม่นยำขึ้นกับตำแหน่งเกิดจริง ใช้ --lat/--lon เพื่อระบุ)"

    # เวลาไทย → UT (ICT − 7 ชม.)
    if local_hour is not None:
        dt_local = bdate.replace(hour=int(local_hour), minute=int(round((local_hour % 1) * 60)))
    else:
        dt_local = bdate.replace(hour=12)  # ไม่มีเวลาเกิด: ใช้เที่ยงวันเพื่อตำแหน่งอาทิตย์อย่างเดียว
    dt_ut = dt_local - timedelta(hours=TZ_OFFSET_H)
    jd = xalen.julian_day(dt_ut.year, dt_ut.month, dt_ut.day, dt_ut.hour + dt_ut.minute / 60)

    # วันไทย: ชั่วโมง < 6 หมายถึงคืนของวันก่อนหน้า
    thai_date = bdate - timedelta(days=1) if (local_hour is not None and local_hour < 6) else bdate
    wd, star, star_note = day_star_for(thai_date, local_hour)

    fc = xalen.full_chart(jd, lat, lon, ayanamsa=0)
    asc = fc["ascendant"]  # tropical เสมอ
    lakkana = (asc - fc["ayanamsa_deg"]) % 360  # Nirayana/Lahiri
    asc_sign = sign_of(asc)
    sun_lon = xalen.planet_longitude(jd, 0)

    lines = []
    add = lines.append
    add(f"ดวงชะตา (xalen {importlib.metadata.version('xalen')})")
    add("=" * 40)
    if a.name:
        add(f"ชื่อ: {a.name}")
    add(f"เกิด: {bdate:%Y-%m-%d}" + (f" {a.time}" if a.time else " (ไม่มีเวลาเกิด)") + " ICT")
    add(f"สถานที่เกิด: {place}")
    add("")
    add(f"ดาวประจำวันเกิด: {star} (เกิดวัน{WEEKDAY_TH[wd]})")
    if star_note:
        add(f"  หมายเหตุ: {star_note}")
    add(f"ราศีอาทิตย์ (Tropical): {fmt_deg(sun_lon)} — ธาตุ{ELEMENTS[sign_of(sun_lon)]}")
    add(f"เลขศาสตร์ (life path): {xalen.life_path(bdate.year, bdate.month, bdate.day)}")
    add("")
    if local_hour is None:
        add("ไม่มีเวลาเกิด → ไม่คำนวณลัคนา/บ้าน/ทักษา (ห้ามเดาเวลา)")
        print("\n".join(lines))
        return
    add(f"ลัคนา (Tropical/Sayana): {fmt_deg(asc)}")
    add(f"ลัคนา (Nirayana/Lahiri): {fmt_deg(lakkana)}")
    add("")
    add("ตำแหน่งดาว (Tropical, บ้าน Whole Sign)")
    for bid, name in BODIES:
        lon = xalen.planet_longitude(jd, bid)
        house = (sign_of(lon) - asc_sign) % 12 + 1
        add(f"  {name:<6} {fmt_deg(lon):<14} บ้าน {house}")
    add("")
    add(f"ทักษาปกรณ์ (เริ่มจาก {star} = บริวาร)")
    for planet, ground in taksa_from(star):
        add(f"  {ground:<6} {planet}")
    print("\n".join(lines))


if __name__ == "__main__":
    main()
