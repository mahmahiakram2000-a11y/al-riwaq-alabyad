import Link from "next/link";

function getDates() {
  const now = new Date();
  const options = { timeZone: "Africa/Algiers" };
  const gregorian = new Intl.DateTimeFormat("ar-DZ", {
    ...options, day: "numeric", month: "long", year: "numeric",
  }).format(now);
  let hijri = "التاريخ الهجري";
  try {
    hijri = new Intl.DateTimeFormat("ar-DZ-u-ca-islamic-umalqura", {
      ...options, day: "numeric", month: "long", year: "numeric",
    }).format(now);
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
        <div className="site-info-bar__dates" aria-label="التقويم الميلادي والهجري">
          <div className="calendar-date-card">
            <span className="calendar-date-label block">التاريخ الميلادي</span>
            <strong className="calendar-date-value block">{dates.gregorian}</strong>
          </div>
          <div className="calendar-date-card">
            <span className="calendar-date-label block">التاريخ الهجري</span>
            <strong className="calendar-date-value block">{dates.hijri}</strong>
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
        <div className="site-info-bar__sticker" aria-label="رسالة المنصة">
          <span aria-hidden="true">✦</span>
          <span>فرص ومعرفة في فضاء واحد</span>
        </div>
        <div className="site-info-bar__visitors">
          <span><small>عدد الزوار</small><strong>سيُفعّل بعد ربط الإحصاءات</strong></span>
        </div>
        <Link className="site-info-bar__report" href="/report-issue">إبلاغ عن خلل</Link>
      </div>
    </section>
  );
}
