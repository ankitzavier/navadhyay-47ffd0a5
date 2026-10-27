export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  keyword: string;
  date: string;
  readMin: number;
  sections: { heading: string; body: string[] }[];
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "how-to-find-pg-near-me",
    title: "PG near me: students ke liye sahi PG kaise chunein",
    description: "PG near me search kar rahe ho? Rent, food, safety aur location check karne ki simple checklist — bina dalal ke sahi paying guest chunein.",
    keyword: "pg near me",
    date: "2026-10-27",
    readMin: 5,
    sections: [
      { heading: "Pehle apna budget aur area fix karo", body: ["Apne college ya coaching se 15–20 minute ki doori wala area chuno. Roz ka travel time bachega to padhai ka time badhega.", "Monthly rent ke saath deposit, bijli aur khane ka kharcha bhi jodo — tabhi asli budget pata chalta hai."] },
      { heading: "Visit se pehle ye 6 cheezein poocho", body: ["Rent mein kya shamil hai (khana, WiFi, laundry)?", "Kamre mein kitne log rahenge?", "Gate timing aur visitor rules kya hain?", "Padhne ke liye shaant jagah aur light ka backup hai?", "Deposit wapas milne ki shartein kya hain?", "Agreement ya receipt milegi?"] },
      { heading: "Safety ko kabhi skip mat karo", body: ["CCTV, gate par entry register, aur warden ya owner ka paas hona dekho. Raat ko area ka mahaul ek baar khud dekh lo.", "Ladkiyon ke liye girls PG mein female staff hona achha sign hai."] },
      { heading: "Navadhyay par PG kaise dhoondhein", body: ["Navadhyay par apna pin code ya shehar likho aur paas ke PG aur hostel dekho — bina account ke bhi search kar sakte ho.", "Owner se baat app ke andar chat se hoti hai, isliye aapka phone number public nahi hota."] },
    ],
  },
  {
    slug: "boys-pg-vs-hostel",
    title: "Boys PG ya hostel: students ke liye kaunsa behtar hai?",
    description: "Boys PG near me aur hostel mein confused ho? Kharcha, aazadi, khana aur padhai ke mahaul ka seedha comparison.",
    keyword: "boys pg near me",
    date: "2026-10-27",
    readMin: 4,
    sections: [
      { heading: "Hostel: rules zyada, tension kam", body: ["Hostel mein aksar khana, safai aur suraksha ek hi jagah milti hai. Rules sakht hote hain, lekin naye shehar mein pehli baar aaye students ke liye ye aasaan hota hai."] },
      { heading: "PG: zyada aazadi, zyada choice", body: ["PG mein single, double ya triple sharing jaise options milte hain. Timing aur rules aksar hostel se thode flexible hote hain.", "Coliving PG mein furnished kamre aur common area milte hain, lekin rent zyada ho sakta hai."] },
      { heading: "Kaise decide karein", body: ["Agar aap competitive exam ki taiyari kar rahe ho to shaant kamra aur paas ki library sabse zaroori hai.", "Budget tight hai to sharing room lo aur padhai ke liye ek achhi self-study library join karo."] },
      { heading: "Dono ek jagah compare karo", body: ["Navadhyay par hostel aur PG dono ek hi search mein dikhte hain, rent aur facilities ke saath. Pasand aaye to app chat se owner se poochho."] },
    ],
  },
  {
    slug: "self-study-library-near-me",
    title: "Library near me: sahi self-study library kaise chunein",
    description: "Library near me dhoond rahe ho? Seat, AC, WiFi, timing aur fees — self-study library chunne ki poori checklist students ke liye.",
    keyword: "library near me",
    date: "2026-10-27",
    readMin: 5,
    sections: [
      { heading: "Self-study library kya hoti hai?", body: ["Ye paid reading room hote hain jahan aapko apni fixed ya flexible seat, shaant mahaul, light aur aksar AC/WiFi milta hai. UPSC, SSC, banking aur NEET/JEE ki taiyari karne wale students inhe bahut use karte hain."] },
      { heading: "Join karne se pehle check karo", body: ["Shift timing — morning, evening ya full day.", "Reserved seat milegi ya first-come?", "Locker, charging point aur pani ki suvidha.", "Monthly fees aur trial day ka option.", "Library mein shor kitna hai — ek ghanta baith ke dekho."] },
      { heading: "Government library bhi option hai", body: ["Bahut se shehron mein district aur public library kam fees mein reading room deti hain. Wahan seat jaldi bhar jaati hai, isliye subah jaldi pahuncho."] },
      { heading: "Navadhyay par library kaise milegi", body: ["Navadhyay par paas ki libraries, unki fees aur facilities dekho. Member banne ke baad QR se attendance aur apni study streak bhi track kar sakte ho."] },
    ],
  },
  {
    slug: "study-routine-for-competitive-exams",
    title: "Library mein padhai ka routine: competitive exam ke liye",
    description: "Library mein roz 8 ghante kaise padhein? Pomodoro, breaks, revision aur streak ke saath ek simple study routine.",
    keyword: "study routine for competitive exams",
    date: "2026-10-27",
    readMin: 4,
    sections: [
      { heading: "Fixed time, fixed seat", body: ["Roz ek hi time par library pahuncho. Dimaag ko aadat lag jaati hai aur shuru karne mein kam mehnat lagti hai."] },
      { heading: "45 minute padho, 5 minute break", body: ["Lambe session ko 45 minute ke tukdon mein todo. Break mein phone nahi — paani piyo, thoda chalo.", "Navadhyay ka focus timer isi 45/5 cycle par chalta hai."] },
      { heading: "Har din ka hisaab rakho", body: ["Raat ko likho ki aaj kitne ghante padhe aur kya padha. Hafte ke end mein dekho kahan kami rahi.", "Lagatar padhai ki streak motivation banaye rakhti hai."] },
      { heading: "Revision ko schedule mein daalo", body: ["Hafte mein ek din sirf revision aur mock test ke liye rakho. Naya padhna aur purana yaad rakhna dono zaroori hain."] },
    ],
  },
  {
    slug: "sell-old-books-students",
    title: "Purani books bechein aur second-hand books kharidein",
    description: "Exam ke baad purani books ka kya karein? Students ke liye second-hand books bechne aur sasti books kharidne ka safe tareeka.",
    keyword: "sell old books",
    date: "2026-10-27",
    readMin: 3,
    sections: [
      { heading: "Purani books ki asli keemat", body: ["Competitive exam ki books mehngi hoti hain. Aapki padhi hui book kisi junior ke liye aadhi keemat mein kaam aa sakti hai — aur aapko kuch paise wapas mil jaate hain."] },
      { heading: "Achhi listing kaise banayein", body: ["Saaf photo lagao, edition aur saal likho, aur highlight ya notes hain to batao. Imaandaar listing jaldi bikti hai."] },
      { heading: "Safe tarike se deal karo", body: ["Public jagah par milo aur book dekh kar hi paise do. Apna number har jagah share mat karo.", "Navadhyay par buyer aur seller app ke andar chat karte hain, isliye number private rehta hai."] },
    ],
  },
];

export const getPost = (slug: string) => BLOG_POSTS.find((p) => p.slug === slug);
