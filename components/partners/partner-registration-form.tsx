"use client";
import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import algeriaLocations from "@/data/algeria-locations.json";

const sections = [
  { id: "engineering", title: "التصاميم الهندسية والتخطيط العمراني", items: ["الهندسة المدنية والهياكل الإنشائية","الهندسة المعمارية والتهيئة العمرانية","الهندسة الطوبوغرافية ومسح الأراضي","الهندسة الكهربائية والأنظمة الميكانيكية","الهندسة التخطيطية وإدارة المشاريع","مكاتب الدراسات التقنية والهندسية","هندسة الأنظمة الصوتية","تخصصات هندسية أخرى"] },
  { id: "construction", title: "أشغال البناء والتخصصات التنفيذية", items: ["البناء المعماري والتشطيبات الأساسية","القوالب والشدات الخرسانية","حديد التسليح","الأسقف القرميدية","العزل الحراري والصوتي والمائي","الأسقف المستعارة والجبس بورد","الطلاء والتشطيبات النهائية","تركيب الواجهات الخارجية","التلحيم والأشغال المعدنية","تركيب الأبواب والنوافذ","تركيب أبواب المرائب","النجارة المعمارية"] },
  { id: "technical", title: "التقنيون والحرفيون", items: ["أنظمة السباكة والتدفئة المركزية","أنظمة التكييف والتبريد المركزي","أنظمة التهوية ومعالجة الهواء","أنظمة إطفاء الحرائق","الأنظمة الكهربائية للمباني","أنظمة المصاعد والسلالم الكهربائية","أنظمة التيار الضعيف والاتصالات","أنظمة كاميرات المراقبة والأمن الإلكتروني","أنظمة الطاقة والطاقة الشمسية","شبكات البنية التحتية والمرافق الحضرية","أنظمة الضخ ومعالجة المياه","تجهيزات المسابح والنوافير","تركيب الهوائيات وأطباق الاستقبال الفضائي"] },
  { id: "operators", title: "مشغلو الآليات والمعدات الثقيلة", items: ["مشغل الحفارة","مشغل الجرافة","مشغل غرافة التحميل","مشغل غرافة الذراع الخلفي","مشغل الرافعة المتنقلة","مشغل الرافعة الشوكية التلسكوبية","مشغل الرافعة السلية","مشغل الرافعة الشوكية","مشغل الرافعة البرجية","مشغل شاحنة خلط الخرسانة","مشغل شاحنة ضخ الخرسانة","مشغل شاحنة القلابة","مشغل محطة خلط الخرسانة","صيانة الآليات الثقيلة"] },
  { id: "support", title: "تخصصات متنوعة ومهن مساندة", items: ["العمال العامون ومتعددو المهام","مسيرو المؤسسات","مراقبو الجودة","المسعفون وأطباء مواقع العمل","مسؤولو وأعوان السلامة المهنية","أعوان الحراسة والأمن","الطباخون ومساعدو الطهاة","تسيير قواعد الحياة","أعوان النظافة والتنظيف","سائقو المركبات ونقل العمال","أعوان المخازن وتسيير العتاد","التموين والمشتريات","الأعوان الإداريون لمواقع العمل","تنظيم حركة المرور والآليات","تسيير النفايات ونظافة الموقع"] },
  { id: "contractors", title: "المقاولون وتوفير موارد المشاريع", items: ["المقاولات العامة للبناء","مقاولات الأشغال العمومية والتهيئة الخارجية","مقاولات إنجاز الهياكل والأشغال الكبرى","مقاولات التشطيبات وتسليم المشاريع","مقاولات المشاريع الصناعية والتجارية","مقاولات التهيئة العقارية والمشاريع السكنية","توفير فرق العمل واليد العاملة","المقاولة الفرعية وإسناد الأشغال","كراء الآليات والمعدات الثقيلة مع المشغلين","كراء الآليات والمعدات دون مشغلين","توفير معدات ووسائل الورشات","الخدمات اللوجستية والتموين"] },
];
const input = "min-h-12 w-full rounded-xl border border-[#BFCFC4] bg-[#F8FAF8] px-4 py-3 text-sm text-[#20392D] outline-none focus:border-[#34765A] focus:ring-2 focus:ring-[#34765A]/15";
const label = "mb-2 block text-sm font-extrabold text-[#365343]";
type DraftImage = { file: File; url: string };

export function PartnerRegistrationForm() {
  const [kind,setKind] = useState("individual");
  const [sectionId,setSectionId] = useState("engineering");
  const [specialty,setSpecialty] = useState("");
  const [contact,setContact] = useState("");
  const [organization,setOrganization] = useState("");
  const [wilaya,setWilaya] = useState("");
  const [commune,setCommune] = useState("");
  const [coverage,setCoverage] = useState("");
  const [experience,setExperience] = useState("");
  const [qualification,setQualification] = useState("");
  const [description,setDescription] = useState("");
  const [phone,setPhone] = useState("");
  const [publicPhone,setPublicPhone] = useState(false);
  const [images,setImages] = useState<DraftImage[]>([]);
  const [replaceIndex,setReplaceIndex] = useState<number|null>(null);
  const [preview,setPreview] = useState(false);
  const [notice,setNotice] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const urls = useRef(new Set<string>());
  const section = sections.find((item)=>item.id===sectionId)!;
  const province = algeriaLocations.find((item)=>item.code===wilaya);
  useEffect(()=>()=>{urls.current.forEach((url)=>URL.revokeObjectURL(url));urls.current.clear();},[]);
  const addImages=(event:ChangeEvent<HTMLInputElement>)=>{
    const files=Array.from(event.target.files??[]);
    if(replaceIndex!==null){
      const file=files[0];const index=replaceIndex;setReplaceIndex(null);
      if(file&&["image/jpeg","image/png","image/webp"].includes(file.type)&&file.size<=5*1024*1024){
        const old=images[index];if(old){URL.revokeObjectURL(old.url);urls.current.delete(old.url);}
        const url=URL.createObjectURL(file);urls.current.add(url);
        setImages((current)=>current.map((item,i)=>i===index?{file,url}:item));setNotice("");
      }else if(file){setNotice("الصورة غير مقبولة. استخدم JPG أو PNG أو WEBP بحجم لا يتجاوز 5 ميغابايت.");}
      event.target.value="";return;
    }
    const added:DraftImage[]=[];
    for(const file of files){
      if(images.length+added.length>=6) break;
      if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>5*1024*1024) continue;
      const url=URL.createObjectURL(file);urls.current.add(url);added.push({file,url});
    }
    setImages((current)=>[...current,...added]);
    setNotice(added.length<files.length?"تم تجاهل بعض الملفات. يسمح بست صور JPG أو PNG أو WEBP، بحد أقصى 5 ميغابايت للصورة.":"");
    event.target.value="";
  };
  const removeImage=(index:number)=>{
    const target=images[index];if(target){URL.revokeObjectURL(target.url);urls.current.delete(target.url);}
    setImages((current)=>current.filter((_,i)=>i!==index));
  };
  const submit=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();setPreview(false);
    if(!specialty){setNotice("يرجى اختيار التخصص أو الخدمة.");return;}
    if(!images.length){setNotice("أرفق صورة واحدة على الأقل للأعمال أو النشاط أو المعدات.");return;}
    setPreview(true);setNotice("هذه معاينة محلية فقط؛ لم يتم إرسال الطلب أو حفظ البيانات أو رفع الصور.");
  };
  const reset=()=>{setPreview(false);setNotice("");};
  return <form onSubmit={submit} className="space-y-7">
    <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-7">
      <h2 className="text-lg font-black text-[#214632]">1. طبيعة التسجيل والتخصص</h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {([["individual","مهني أو حرفي أو عامل مستقل"],["company","مؤسسة أو مكتب مهني"],["contractor","مقاول أو مؤسسة إنجاز"],["equipment","مؤسسة كراء أو توفير آليات ومعدات"]] as const).map(([value,title])=><label key={value} className={"flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border p-4 text-sm font-bold "+(kind===value?"border-[#34765A] bg-[#EDF5EF] text-[#214632]":"border-[#D5E0D8] bg-[#FAFCFA] text-[#53675B]")}><input type="radio" name="kind" checked={kind===value} onChange={()=>{setKind(value);reset();}} className="h-4 w-4 accent-[#236047]"/>{title}</label>)}
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <label><span className={label}>القسم المهني</span><select className={input} value={sectionId} onChange={(e)=>{setSectionId(e.target.value);setSpecialty("");reset();}}>{sections.map((s)=><option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
        <label><span className={label}>التخصص أو الخدمة</span><select required className={input} value={specialty} onChange={(e)=>{setSpecialty(e.target.value);reset();}}><option value="">اختر التخصص</option>{section.items.map((item)=><option key={item}>{item}</option>)}</select></label>
      </div>
    </section>
    <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-7">
      <h2 className="text-lg font-black text-[#214632]">2. بيانات صاحب النشاط</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <label><span className={label}>{kind==="individual"?"الاسم واللقب":"اسم المسؤول أو جهة الاتصال"}</span><input required maxLength={120} className={input} value={contact} onChange={(e)=>setContact(e.target.value)} placeholder="الاسم الذي سيظهر في الملف"/></label>
        {kind!=="individual"?<label><span className={label}>اسم المؤسسة أو المكتب</span><input required maxLength={160} className={input} value={organization} onChange={(e)=>setOrganization(e.target.value)} placeholder="الاسم التجاري أو المهني"/></label>:null}
        <label><span className={label}>الولاية</span><select required className={input} value={wilaya} onChange={(e)=>{setWilaya(e.target.value);setCommune("");}}><option value="">اختر الولاية</option>{algeriaLocations.map((item)=><option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
        <label><span className={label}>البلدية</span><select required disabled={!province} className={input} value={commune} onChange={(e)=>setCommune(e.target.value)}><option value="">اختر البلدية</option>{province?.communes.map((item)=><option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
        <label className="md:col-span-2"><span className={label}>نطاق العمل والتنقل</span><textarea required rows={3} maxLength={500} className={input+" h-auto"} value={coverage} onChange={(e)=>setCoverage(e.target.value)} placeholder="داخل الولاية، الولايات المجاورة، أو كامل التراب الوطني..."/></label>
        {kind==="equipment"?<label className="md:col-span-2"><span className={label}>الآليات والمعدات والموارد المتاحة</span><textarea required rows={3} maxLength={700} className={input+" h-auto"} value={description} onChange={(e)=>setDescription(e.target.value)} placeholder="اذكر نوع الآليات أو المعدات، وهل تتوفر مع مشغل أو بدونه..."/></label>:<label className="md:col-span-2"><span className={label}>نبذة عن النشاط والخدمات والخبرة الميدانية</span><textarea required rows={4} maxLength={1200} className={input+" h-auto"} value={description} onChange={(e)=>setDescription(e.target.value)} placeholder="عرّف بخدماتك والأعمال التي تنفذها ونوعية المشاريع..."/></label>}
        {kind!=="equipment"?<><label><span className={label}>سنوات الخبرة</span><input type="number" min="0" max="70" className={input} value={experience} onChange={(e)=>setExperience(e.target.value)} placeholder="اختياري"/></label><label><span className={label}>الشهادة أو المؤهل أو جهة التكوين</span><input maxLength={180} className={input} value={qualification} onChange={(e)=>setQualification(e.target.value)} placeholder="اختياري بحسب طبيعة التخصص"/></label></>:null}
      </div>
    </section>
    <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-black text-[#214632]">3. صور النشاط والأعمال</h2><span className="text-xs font-bold text-[#718176]">{images.length} / 6 صور</span></div>
      <p className="mt-2 text-sm leading-7 text-[#68796D]">أرفق صوراً للأعمال المنجزة أو الورشات أو المعدات أو واجهة المؤسسة. لا ترفق وثائق الهوية أو الملكية أو العقود. JPG وPNG وWEBP، بحد أقصى 5 ميغابايت للصورة.</p>
      <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={addImages} className="mt-4 block w-full text-sm file:ml-3 file:rounded-lg file:border-0 file:bg-[#EAF2EC] file:px-4 file:py-2 file:font-bold file:text-[#285C49]"/>
      {images.length?<div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">{images.map((image,index)=><div key={image.url} className="overflow-hidden rounded-xl border border-[#D5E0D8] bg-[#F8FAF8]"><img src={image.url} alt={"صورة النشاط "+(index+1)} className="h-36 w-full object-cover"/><div className="flex items-center justify-between gap-2 p-2"><span className="text-xs font-bold text-[#53675B]">{index===0?"الصورة الرئيسية":"صورة "+(index+1)}</span><div className="flex gap-1"><button type="button" onClick={()=>{setReplaceIndex(index);fileInput.current?.click();}} className="rounded-lg border border-[#BFCFC4] px-2 py-1 text-xs font-bold text-[#285C49]">استبدال</button><button type="button" onClick={()=>removeImage(index)} className="rounded-lg border border-[#E6C7C4] px-2 py-1 text-xs font-bold text-[#9B4640]">حذف</button></div></div></div>)}</div>:<div className="mt-4 rounded-xl border border-dashed border-[#BFCFC4] bg-[#F8FAF8] p-6 text-center text-sm text-[#7A887E]">لم تتم إضافة صور بعد.</div>}
    </section>
    <section className="rounded-2xl border-2 border-[#C8D8CD] bg-white p-5 shadow-sm md:p-7">
      <h2 className="text-lg font-black text-[#214632]">4. معلومات التواصل</h2>
      <label className="mt-5 block"><span className={label}>رقم الهاتف للتواصل مع الإدارة</span><input required type="tel" inputMode="tel" maxLength={30} className={input} value={phone} onChange={(e)=>setPhone(e.target.value)} placeholder="رقم هاتف واحد"/></label>
      <label className="mt-4 flex items-start gap-3 rounded-xl border border-[#D5E0D8] bg-[#F8FAF8] p-4 text-sm leading-7 text-[#53675B]"><input type="checkbox" checked={publicPhone} onChange={(e)=>setPublicPhone(e.target.checked)} className="mt-1 h-4 w-4 accent-[#236047]"/><span>أوافق على إظهار رقم الهاتف في ملفي المهني للزوار. إذا لم أحدد هذا الخيار، يبقى الرقم مخصصاً للتواصل الإداري.</span></label>
    </section>
    <aside className="rounded-2xl border border-[#D8CBAA] bg-[#FBF8EF] p-5 text-sm leading-8 text-[#74684D]"><strong className="text-[#65532F]">تنبيه الخصوصية:</strong> الرواق الأبيض دليل للتعريف بالمهنيين وربط الأطراف فقط. لا نطلب وثائق الهوية أو الملكية أو العقود. يتحقق صاحب المشروع من المؤهلات والاتفاقات مباشرة مع المهني، وتُستكمل الإجراءات الرسمية عند الحاجة لدى الجهات المختصة.</aside>
    {notice?<p role="status" className="rounded-xl border border-[#D8CBAA] bg-[#FBF8EF] p-4 text-sm font-bold leading-7 text-[#74684D]">{notice}</p>:null}
    <button type="submit" className="min-h-13 w-full rounded-xl border border-[#2C7156] bg-[#236047] px-6 py-4 text-sm font-extrabold text-white shadow-md transition hover:bg-[#194B38]">معاينة الملف المهني قبل الإرسال</button>
    {preview?<section className="space-y-5 rounded-2xl border-2 border-[#34765A] bg-[#F8FBF8] p-5 shadow-lg md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-black text-[#214632]">معاينة الملف المهني</h2><span className="rounded-full border border-[#B9D7C2] bg-[#EDF6EF] px-3 py-1 text-xs font-extrabold text-[#286344]">معاينة محلية</span></div>
      <div className="grid gap-3 sm:grid-cols-2"><p><strong>الصفة:</strong> {kind==="individual"?"مهني مستقل":kind==="company"?"مؤسسة أو مكتب":kind==="contractor"?"مقاول أو مؤسسة إنجاز":"مؤسسة آليات ومعدات"}</p><p><strong>القسم:</strong> {section.title}</p><p><strong>التخصص:</strong> {specialty}</p><p><strong>الاسم:</strong> {contact}</p>{organization?<p><strong>المؤسسة:</strong> {organization}</p>:null}<p><strong>الموقع:</strong> {province?.name}، {province?.communes.find((item)=>item.code===commune)?.name}</p><p><strong>الهاتف:</strong> {publicPhone?phone:"غير معروض للزوار"}</p>{experience?<p><strong>الخبرة:</strong> {experience} سنة</p>:null}{qualification?<p><strong>المؤهل:</strong> {qualification}</p>:null}</div>
      <div><strong>نطاق العمل:</strong><p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-[#53675B]">{coverage}</p></div><div><strong>نبذة النشاط:</strong><p className="mt-1 whitespace-pre-wrap text-sm leading-7 text-[#53675B]">{description}</p></div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{images.map((image,index)=><img key={image.url} src={image.url} alt={"معاينة صورة "+(index+1)} className="h-36 w-full rounded-xl border border-[#D5E0D8] object-cover"/>)}</div>
      <p className="rounded-xl border border-[#D8CBAA] bg-[#FBF8EF] p-4 text-xs leading-7 text-[#74684D]">هذه المعاينة لا ترسل الطلب ولا تحفظه. الإرسال الفعلي ورفع الصور وربط الملف بلوحة الإدارة ستتم إضافتها في المرحلة الوظيفية.</p>
      <button type="button" onClick={reset} className="min-h-11 rounded-xl border border-[#AFC3B5] bg-white px-5 py-2 text-sm font-bold text-[#285C49]">العودة إلى التعديل</button>
    </section>:null}
  </form>;
}
