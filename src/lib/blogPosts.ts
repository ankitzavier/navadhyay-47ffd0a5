import pgImg from "@/assets/blog/pg-guide.jpg";
import libraryImg from "@/assets/blog/library-guide.jpg";
import budgetImg from "@/assets/blog/budget-guide.jpg";
import routineImg from "@/assets/blog/study-routine.jpg";
import booksImg from "@/assets/blog/old-books.jpg";
import skillsImg from "@/assets/blog/skills-guide.jpg";

export const BLOG_CATEGORIES = [
  "Student Help",
  "Indian Student Problems",
  "Indian Education",
] as const;
export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  keyword: string;
  category: BlogCategory;
  date: string;
  readMin: number;
  image: string;
  imageAlt: string;
  takeaways: string[];
  sections: { heading: string; body: string[] }[];
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "how-to-find-pg-near-me",
    title: "PG near me: naye shehar mein sahi PG kaise chunein",
    description: "PG near me search kar rahe ho? Rent, khana, safety, deposit aur location check karne ki simple checklist — bina dalal ke sahi paying guest chunein.",
    keyword: "pg near me",
    category: "Indian Student Problems",
    date: "2026-11-06",
    readMin: 6,
    image: pgImg,
    imageAlt: "Student apne naye PG room mein backpack ke saath khadi hai",
    takeaways: ["College ya coaching se 15–20 minute ki doori rakho", "Rent ke saath deposit, bijli aur khane ka kharcha jodo", "Deposit refund ki shartein likhit mein lo"],
    sections: [
      { heading: "Pehle budget aur area fix karo", body: ["Apne college ya coaching se 15–20 minute ki doori wala area chuno. Roz ka travel time bachega to padhai ka time badhega.", "Monthly rent ke saath deposit, bijli aur khane ka kharcha bhi jodo — tabhi asli budget pata chalta hai."] },
      { heading: "Visit se pehle ye sawal poocho", body: ["Rent mein kya shamil hai — khana, WiFi, laundry?", "Kamre mein kitne log rahenge, aur gate timing kya hai?", "Padhne ke liye shaant jagah aur light ka backup hai?", "Deposit wapas milne ki shartein kya hain, aur receipt milegi?"] },
      { heading: "Safety ko kabhi skip mat karo", body: ["CCTV, entry register aur owner ya warden ka paas hona dekho. Raat ko area ka mahaul ek baar khud dekh lo.", "Girls PG mein female staff hona ek achha sign hai."] },
      { heading: "Navadhyay par PG kaise dhoondhein", body: ["Apna pin code ya shehar likho aur paas ke PG aur hostel dekho — bina account ke bhi search kar sakte ho.", "Owner se baat app ke andar chat se hoti hai, isliye aapka phone number public nahi hota."] },
    ],
  },
  {
    slug: "self-study-library-near-me",
    title: "Library near me: room ya self-study library — kahan padhai behtar?",
    description: "Library near me dhoond rahe ho? Seat, AC, WiFi, timing aur fees — self-study library chunne ki poori checklist aur room study se comparison.",
    keyword: "library near me",
    category: "Student Help",
    date: "2026-11-05",
    readMin: 5,
    image: libraryImg,
    imageAlt: "Shaant self-study library mein students lamp ke neeche padh rahe hain",
    takeaways: ["Room par distraction zyada, library mein routine banta hai", "Join karne se pehle ek trial day lo", "Reserved seat aur shift timing confirm karo"],
    sections: [
      { heading: "Room study ki asli dikkat", body: ["Room par phone, dost, bistar aur shor — sab padhai se dhyan hatate hain. Library mein sab log padh rahe hote hain, isliye mann bhi lagta hai."] },
      { heading: "Self-study library kya deti hai", body: ["Paid reading room mein fixed ya flexible seat, shaant mahaul, achhi light aur aksar AC/WiFi milta hai. UPSC, SSC, banking aur NEET/JEE ke students inhe bahut use karte hain."] },
      { heading: "Join karne se pehle check karo", body: ["Shift timing — morning, evening ya full day.", "Reserved seat milegi ya first-come?", "Locker, charging point aur peene ka paani.", "Monthly fees aur trial day ka option."] },
      { heading: "Navadhyay par library kaise milegi", body: ["Paas ki libraries, unki fees aur facilities dekho. Member banne ke baad QR se attendance aur apni study streak track kar sakte ho."] },
    ],
  },
  {
    slug: "student-monthly-budget-india",
    title: "Student monthly budget: rent, khana aur books mein paise kaise bachayein",
    description: "Ghar se door padhne wale Indian students ke liye monthly budget banane ka simple tareeka — rent, mess, travel aur books ke kharche control karo.",
    keyword: "student monthly budget india",
    category: "Indian Student Problems",
    date: "2026-11-04",
    readMin: 5,
    image: budgetImg,
    imageAlt: "Student notebook mein monthly budget likh rahi hai, paas mein sikke aur tiffin",
    takeaways: ["Mahine ki shuruaat mein kharcha likh kar fix karo", "Sharing room aur purani books se badi bachat hoti hai", "Thoda emergency fund alag rakho"],
    sections: [
      { heading: "Pehle likho, phir kharcho", body: ["Mahina shuru hote hi rent, khana, travel, phone aur books ka hissa likh lo. Jo likha hota hai, wahi control mein rehta hai."] },
      { heading: "Sabse bade kharche kahan kam hote hain", body: ["Sharing room ya hostel lene se rent kam hota hai.", "Mess ya tiffin roz bahar khane se sasta padta hai.", "Seniors se purani books lene se har semester bachat hoti hai."] },
      { heading: "Chhote kharche, bada asar", body: ["Roz ki chai-snacks aur online orders mahine ke end mein bada number ban jaate hain. Hafte mein ek baar apna hisaab dekho."] },
      { heading: "Emergency ke liye thoda alag rakho", body: ["Har mahine thodi rakam alag rakho — bimari, phone kharab hona ya achanak travel ke liye."] },
    ],
  },
  {
    slug: "study-routine-for-competitive-exams",
    title: "Competitive exam study routine: burnout ke bina roz padhai",
    description: "UPSC, SSC, banking ya NEET ki taiyari? 45/5 focus cycle, revision aur study streak ke saath ek simple routine jo lambe time tak chale.",
    keyword: "study routine for competitive exams",
    category: "Indian Education",
    date: "2026-11-03",
    readMin: 5,
    image: routineImg,
    imageAlt: "Aspirant exam books aur timer ke saath padh rahi hai",
    takeaways: ["Fixed time aur fixed seat se aadat banti hai", "45 minute padho, 5 minute break", "Hafte mein ek din sirf revision"],
    sections: [
      { heading: "Fixed time, fixed seat", body: ["Roz ek hi time par padhai shuru karo. Dimaag ko aadat lag jaati hai aur shuru karne mein kam mehnat lagti hai."] },
      { heading: "45 minute padho, 5 minute break", body: ["Lambe session ko 45 minute ke tukdon mein todo. Break mein phone nahi — paani piyo, thoda chalo.", "Navadhyay ka focus timer isi 45/5 cycle par chalta hai."] },
      { heading: "Burnout ke signs pehchano", body: ["Neend kam hona, padha hua yaad na rehna, ya roz chidchidapan — ye rukne ke signal hain. Achhi neend bhi taiyari ka hissa hai."] },
      { heading: "Revision ko schedule mein daalo", body: ["Hafte mein ek din sirf revision aur mock test ke liye rakho. Raat ko likho aaj kitne ghante aur kya padha."] },
    ],
  },
  {
    slug: "sell-old-books-students",
    title: "Purani books bechein aur second-hand books safely kharidein",
    description: "Exam ke baad purani books ka kya karein? Students ke liye second-hand books bechne aur sasti books kharidne ka safe tareeka.",
    keyword: "sell old books",
    category: "Student Help",
    date: "2026-11-02",
    readMin: 4,
    image: booksImg,
    imageAlt: "Do students college campus mein purani books exchange kar rahe hain",
    takeaways: ["Saaf photo aur sahi edition likho", "Public jagah par milo, book dekh kar paise do", "Apna number har jagah share mat karo"],
    sections: [
      { heading: "Purani books ki asli keemat", body: ["Exam ki books mehngi hoti hain. Aapki padhi hui book kisi junior ke kaam aa sakti hai — aur aapko kuch paise wapas mil jaate hain."] },
      { heading: "Achhi listing kaise banayein", body: ["Saaf photo lagao, edition aur saal likho, aur highlight ya notes hain to batao. Imaandaar listing jaldi bikti hai."] },
      { heading: "Safe tarike se deal karo", body: ["Public jagah par milo aur book dekh kar hi paise do.", "Navadhyay par buyer aur seller app ke andar chat karte hain, isliye number private rehta hai."] },
    ],
  },
  {
    slug: "skills-for-small-town-students",
    title: "Chhote shehar ke students: degree ke saath skills kaise banayein",
    description: "Tier-2 aur tier-3 shehron ke students ke liye padhai ke saath free online skills, projects aur resume banane ka practical raasta.",
    keyword: "skills for college students india",
    category: "Indian Education",
    date: "2026-11-01",
    readMin: 5,
    image: skillsImg,
    imageAlt: "Student ghar par laptop par online skill seekh rahi hai",
    takeaways: ["Ek skill chuno aur 30 din lagatar seekho", "Chhote projects banao, certificate se zyada kaam dikhata hai", "Earning apps se pehle unke rules padho"],
    sections: [
      { heading: "Degree kaafi kyun nahi lagti", body: ["Bahut se chhote shehron ke colleges mein placement aur guidance kam hoti hai. Aisi situation mein khud ki skill aapko aage rakhti hai."] },
      { heading: "Kaunsi skill se shuru karein", body: ["Excel, typing, basic design, communication ya coding — jo aapke goal se jude, wahi chuno. Ek saath sab mat seekho."] },
      { heading: "Kaam dikhao, sirf certificate nahi", body: ["Har skill ke saath ek chhota project banao — ek sheet, ek poster, ek website. Yahi aapka resume ban jaata hai."] },
      { heading: "Padhai ke saath thodi kamai", body: ["Navadhyay ke Earn section mein student-friendly apps hain. Join karne se pehle rules aur age limit zaroor padho."] },
    ],
  },
];

export const getPost = (slug: string) => BLOG_POSTS.find((p) => p.slug === slug);
