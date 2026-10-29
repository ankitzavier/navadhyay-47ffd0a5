import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

export interface FaqItem { q: string; a: string }

export const studentFaqs: FaqItem[] = [
  { q: 'Kya Navadhyay students ke liye free hai?', a: 'Haan. Account banana, libraries, PG aur hostels search karna aur owners se chat karna free hai.' },
  { q: 'Kya search karne ke liye login zaroori hai?', a: 'Nahi. Aap bina login ke search kar sakte ho. Poori details dekhne aur owner se baat karne ke liye free account chahiye.' },
  { q: 'Mera phone number owner ko dikhega?', a: 'Nahi. Saari baat-cheet app ke andar chat se hoti hai, aapki contact details private rehti hain.' },
  { q: 'Purani books kaise bechun?', a: 'Sign in karke "Sell" par jao, book ki photo aur price daalo — aas-paas ke students aapse chat kar sakte hain.' },
  { q: 'Library membership kaise join karun?', a: 'Library page par request bhejo. Owner approve karega, phir aapko member code aur QR entry mil jaayegi.' },
];

export const ownerFaqs: FaqItem[] = [
  { q: 'Main kaunsi listing daal sakta hoon?', a: 'Library, hostel, PG aur coaching center — sab ek hi owner account se manage kar sakte ho.' },
  { q: 'Listing kaise add karun?', a: 'Owner account banao, "Add listing" par jao, photos, price, facilities aur address bharo — listing turant live ho jaati hai.' },
  { q: 'Kya main listing pause ya edit kar sakta hoon?', a: 'Haan. My Listings mein kabhi bhi Edit, Pause ya Delete kar sakte ho.' },
  { q: 'Students mujhse kaise contact karenge?', a: 'App ke private chat se. Aapki enquiries, views aur saves dashboard par dikhte hain.' },
  { q: 'Attendance aur fees track ho sakti hai?', a: 'Haan. QR attendance, seat map, billing reminders aur reports owner tools mein milte hain.' },
];

export default function LandingFaq({ items, title = 'Aksar pooche jaane wale sawaal' }: { items: FaqItem[]; title?: string }) {
  return (
    <section className="mx-auto w-full max-w-3xl px-5 py-16 md:py-20" aria-labelledby="faq-title">
      <p className="text-center text-xs font-semibold uppercase tracking-widest text-primary">FAQ</p>
      <h2 id="faq-title" className="mt-2 text-center text-2xl font-semibold tracking-tight text-foreground md:text-3xl">{title}</h2>
      <Accordion type="single" collapsible className="mt-8 rounded-2xl border border-border bg-card px-5">
        {items.map((f, i) => (
          <AccordionItem key={f.q} value={`faq-${i}`} className={i === items.length - 1 ? 'border-b-0' : ''}>
            <AccordionTrigger className="text-left text-base font-medium">{f.q}</AccordionTrigger>
            <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}
