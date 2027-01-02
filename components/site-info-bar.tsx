import Link from "next/link";

function getDates() {
  const now = new Date();
  const options = { timeZone: "Africa/Algiers" };
  const gregorianParts = new Intl.DateTimeFormat("ar-DZ", {
    ...options, day: "2-digit", month: "long", year: "numeric",
  }).formatToParts(now);
  const gregorian = gregorianParts.filter((part) => ["day", "month", "year"].includes(part.type)).map((part) => part.value).join(" ") + " ميلادي";
  let hijri = "التاريخ الهجري غير متاح";
  try {
    const hijriParts = new Intl.DateTimeFormat("ar-DZ-u-ca-islamic-umalqura", {
      ...options, day: "2-digit", month: "long", year: "numeric",
    }).formatToParts(now);
    hijri = hijriParts.filter((part) => ["day", "month", "year"].includes(part.type)).map((part) => part.value).join(" ") + " هـجري";
  } catch {}
  return { gregorian, hijri };
}

// عند نشر إعلان مهم، أضف عنوانه ورابطه هنا؛ اترك الرابط فارغاً لإظهار «قيد التطوير».
const announcement = {
  title: "مساحة الإعلانات المهمة",
  href: "",
};

export function SiteInfoBar() {
  const dates = getDates();
  return (
    <section className="site-info-bar" aria-label="معلومات المنصة">
      <div className="site-info-bar__inner">
        <div className="site-info-bar__dates" aria-label="التاريخان الهجري والميلادي">
          <div className="calendar-date-card">
            <strong className="calendar-date-value">{dates.hijri}</strong>
            <strong className="calendar-date-value">{dates.gregorian}</strong>
          </div>
        </div>
        <div className="site-info-bar__announcement" aria-label="الإعلانات المهمة">
          {announcement.href ? (
            <Link href={announcement.href} className="site-info-bar__announcement-link">
              {announcement.title}
            </Link>
          ) : (
            <span className="site-info-bar__announcement-placeholder">
              {announcement.title} — قيد التطوير
            </span>
          )}
        </div>
        <div className="site-info-bar__legal-guide" aria-label="دليلك لفهم القانون العقاري">
          <span>دليلك لفهم القانون العقاري</span>
        </div>
        <div className="site-info-bar__sticker" aria-label="رسالة المنصة">
          <span aria-hidden="true">✦</span>
          <span>فرص ومعرفة في فضاء واحد</span>
        </div>
        <div className="site-info-bar__visitors">
          <span><small>عدد الزوار</small><strong>سيُفعّل بعد ربط الإحصاءات</strong></span>
        </div>
        <Link className="site-info-bar__report" href="/report-issue">الإبلاغ عن خلل</Link>
      </div>
    </section>
  );
}
