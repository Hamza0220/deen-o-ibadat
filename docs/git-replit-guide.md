# Git, GitHub aur Replit Guide (Lead ke liye, step by step)

Ye guide Hamza (lead) ke liye hai. Har kaam ek ek qadam mein. Jahan "VERIFY" likha hai, wahan screen par jo nazar aaye uske mutabiq chalein, kyunke websites ke buttons badalte rehte hain.

Related: `work-plan.md` (kaun kya banayega), `technical-spec.md` (environment variables, database).

---

## Hissa 1: Accounts aur keys (Day 1, ek dafa)

### 1.1 GitHub repository (private)
1. github.com par login karein → upar right **+** → **New repository**.
2. Name: `deen-o-ibadat`. **Private** chunein.
3. README, .gitignore ya license **add na karein** (project mein pehle se hain).
4. **Create repository** dabayein. Jo URL milega (jaise `https://github.com/<username>/deen-o-ibadat.git`) wo yaad rakhein.

Uske baad Claude Code (aap ki ijazat se) ye commands chalayega:

```powershell
git remote add origin https://github.com/<username>/deen-o-ibadat.git
```

```powershell
git push -u origin master
```

```powershell
git push -u origin setup/project-foundation
```

Pehli dafa push par GitHub login maangega. Wo aap khud karein.

### 1.2 Supabase project
1. supabase.com par account banayein → **New project**.
2. Name: `deen-o-ibadat`. Database password mazboot rakhein aur password manager mein save karein (chat mein mat bhejein).
3. Region: apne users ke qareeb (VERIFY jo options nazar aayein).
4. Project ban jaye to **Project Settings → API** (VERIFY naam) mein ye cheezein milengi:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon / public** key (naye projects mein "publishable" key) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role** key (naye projects mein "secret" key) → `SUPABASE_SERVICE_ROLE_KEY`. **Ye sab se khufiya hai.** Kabhi browser code, chat ya GitHub mein nahi.

### 1.3 Quran Foundation Developer Console
1. https://quran.com/developers → **Open Developer Console** (ya Perks page ka "Get access").
2. Nayi app banayein (Backend/server app).
3. **Client ID** aur **Client Secret** milenge → sirf aap ke computer ki `.env.local` mein (`QF_CLIENT_ID`, `QF_CLIENT_SECRET`). Replit par in ki zaroorat nahi.

### 1.4 `TOKEN_PEPPER`
Ek lamba random string (kam az kam 32 characters). Claude Code aap ke liye bana dega. Ye `.env.local` aur Replit Secrets dono mein same hona chahiye.

### 1.5 `.env.local` (aap ke computer par)
Project folder mein `.env.local` naam ki file (ye GitHub par nahi jati):

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
TOKEN_PEPPER=...
QF_CLIENT_ID=...
QF_CLIENT_SECRET=...
```

---

## Hissa 2: Project ko Replit par le jana

### Raasta A (behtar): GitHub se import
1. Replit par login → **Create App** → **Import from GitHub** (VERIFY button ka naam).
2. GitHub account connect karein, `deen-o-ibadat` repository chunein.
3. Import ke baad Replit ke **Shell** mein:

```bash
npm install
```

### Raasta B: Zip upload (jo zip Claude Code ne banayi)
Zip yahan hai: `E:\hackathon\buildathon\deen-o-ibadat-replit.zip`. Is mein `node_modules` aur `.next` nahi hain (Replit khud banayega), lekin `.git` history hai.

1. Replit par ek nayi khali app banayein (Node.js template, VERIFY).
2. **Files** panel mein zip upload karein (drag and drop).
3. **Shell** mein (VERIFY ke `unzip` maujood ho):

```bash
unzip deen-o-ibadat-replit.zip -d . && rm deen-o-ibadat-replit.zip
```

```bash
npm install
```

4. **Zaroori:** Zip se aayi copy GitHub se judi nahi hoti. Day 2 khatam hone se pehle Replit ke **Git** pane se is project ko GitHub repository se jor dein, warna roz ka merge nahi ho sakega:

```bash
git remote add origin https://github.com/<username>/deen-o-ibadat.git
```

### 2.1 Replit Secrets
Replit mein **Tools → Secrets** (VERIFY) mein ye add karein:

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase se |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase se |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase se (khufiya) |
| `TOKEN_PEPPER` | `.env.local` wala same |

`QF_CLIENT_ID` aur `QF_CLIENT_SECRET` Replit par **mat** daalein; Quran content sirf local script banati hai.

### 2.2 Replit par app chalana

```bash
npm run dev
```

Preview na khule to:

```bash
npx next dev -H 0.0.0.0 -p 3000
```

---

## Hissa 3: Replit Agent ko kaam dena

1. Replit Shell mein Agent ki branch banayein:

```bash
git switch -c feature/iftar-table
```

2. Agent ko `work-plan.md` Section 6.0 wala **context prompt** dein.
3. Phir Section 6.1 (**Iftar Table**) wala prompt.
4. Iftar Table merge ho jaye, tab naye din:

```bash
git switch master
```

```bash
git pull
```

```bash
git switch -c feature/ask-teacher
```

aur Agent ko Section 6.2 (**Ask a Teacher**) wala prompt dein.

**Agar foundation abhi nahi aayi** (yani `components/ui/` folder maujood nahi): Agent ko kahein ke pehle sirf **database migrations aur API routes** banaye (`supabase/migrations/`, `app/api/iftar/`), UI baad mein jab foundation pull ho jaye. Is tarah koi waqt zaya nahi hota.

### 3.1 Database banana (Supabase)
1. Agent `supabase/migrations/0001_init.sql` banayega (design `technical-spec.md` Section 5 mein).
2. Claude Code isay review karega.
3. Aap Supabase **SQL Editor** mein file ka content paste kar ke **Run** karein.
4. **Database → Replication / Realtime** (VERIFY) mein dekhein ke `iftar_signups`, `iftar_events`, `questions`, `answers` realtime ke liye on hain.

---

## Hissa 3.5: Replit ke $20 credits bachana (zaroor parhein)

Replit Core mein har mahine **$20 ke credits** milte hain. Yehi credits Agent, publishing (deploy), database storage aur Replit AI ke kaam mein lagte hain (Replit docs, 7 Dec 2026). Is liye:

1. **Sab se pehle budget lagayein:** Account → Billing/Usage (VERIFY naam) mein **usage alert** aur **budget limit** set karein, jaise $15, taake credits khatam hone se pehle pata chal jaye.
2. **Free Mode use karein:** Replit docs ke mutabiq Core par Agent ka **Free Mode** roz ke kaam ke liye credits nahi khata, jab tak uski had (allowance) puri na ho. Mehenge modes (Power/Max, VERIFY naam) sirf mushkil kaam ke liye.
3. **Plan mode bhi paise leta hai.** Hamare docs mein plan pehle se likha hai, is liye Agent se dobara plan na banwayein. Seedha `work-plan.md` wale prompts dein.
4. **Ek feature, ek chat.** Har naye kaam ke liye nayi chat. Lambi chat mein har sawal ke sath purana context bhi bhejna padta hai, jo zyada credits khata hai.
5. **Saaf aur chhota kaam dein.** "Sab theek kar do" mat kahein. Kahein: "app/iftar/[id]/page.tsx mein sign-up ke baad list update nahi hoti, sirf isay theek karo."
6. **Har checkpoint ki qeemat dekhein:** Agent tab mein checkpoint ke usage icon par mouse le jayen (dashboard par usage 30 minute baad tak aati hai).
7. **Replit par deploy na karein:** Next.js app server wali hai, is liye Replit par ye "Autoscale" deployment banegi jo credits khati hai. **Vercel ka free plan** use karein. Static deployment free hoti hai, lekin hamari app static nahi.
8. **Replit ka database na banwayein:** hum Supabase (free plan) use kar rahe hain.
9. **Shell, Git aur editor ka istemal free hai.** `npm install`, `npm run dev`, `git` commands chalane par Agent ke credits nahi lagte.
10. **Agent ka kaam khud check karein:** Agent ke banaye hue code ko chala kar dekhein. Ghalti mile to Claude Code se bhi theek karwa sakte hain, jo Replit ke credits nahi khata.

---

## Hissa 4: Roz ka kaam (har din)

### Subah (shuru karne se pehle)
Replit Shell mein:

```bash
git fetch origin
```

```bash
git merge origin/master
```

### Shaam (kaam khatam karke)
Replit Shell mein:

```bash
git add -A
```

```bash
git commit -m "feat(iftar): short description of today's work"
```

```bash
git push -u origin feature/iftar-table
```

### Raat 9 baje: merge (Claude Code aap ke sath)
Aap ke computer par, Claude Code ye karega aur har qadam par aap ko batayega:

```powershell
git fetch origin
```

```powershell
git switch master
```

```powershell
git merge origin/feature/iftar-table
```

```powershell
npm run build
```

Build pass ho to:

```powershell
git push origin master
```

**Conflict aaye to:** ghabrayein nahi. Matlab hai dono ne ek hi file badli. Claude Code dono hisse dekh kar jor dega, aur `work-plan.md` mein note karega ke kis ne folder ke qawaid toray.

---

## Hissa 5: Live karna (deploy)

### Vercel (Next.js ke liye sab se aasan)
1. vercel.com → GitHub se login → **Add New Project** → `deen-o-ibadat`.
2. **Environment Variables** mein wohi 4 values (Section 2.1 wali).
3. **Deploy**. Har baar `master` par push hone se dobara deploy ho jayega.

### Replit Deployments (doosra raasta)
1. Replit mein **Deploy** (VERIFY) → Autoscale ya Reserved VM.
2. Build command: `npm run build`. Run command: `npm run start` (port VERIFY karein).
3. Secrets deployment mein bhi hon (`NEXT_PUBLIC_` wale build ke waqt chahiye).

### Live hone ke baad
- Phone aur laptop dono par link kholein.
- `testing-demo-submission.md` ke saare tests chalayein.

---

## Hissa 6: Ghaltiyan jo nahi karni
- `.env.local` ya koi key GitHub par push nahi karni.
- Replit aur yahan **ek hi file** ek sath edit nahi karni.
- Deadline ke baad koi commit ya push nahi.
- Repository private rakhein jab tak submission ka form public link na maange (judges ko live app ka link chahiye, code ka nahi; **VERIFY** submission form).
