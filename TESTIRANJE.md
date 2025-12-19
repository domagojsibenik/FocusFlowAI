# 🧪 Testiranje Google Auth i Identity Separation

## Brza Provjera Setup-a

```bash
# 1. Provjeri environment varijable
npx tsx scripts/test-auth-setup.ts

# 2. Pokreni dev server
npm run dev

# 3. Otvori http://localhost:3000
```

---

## Test Scenariji

### ✅ SCENARIO 1: Email Signup (Normalan Flow)

**Koraci:**
1. Idi na http://localhost:3000/signup
2. Unesi email: `test1@example.com`
3. Klikni "Continue"
4. **Očekuješ:**
   - ✅ Poruka "Sending code..."
   - ✅ Redirect na `/verify`
   - ✅ Email sa OTP kodom
5. Unesi OTP kod
6. **Očekuješ:**
   - ✅ Uspješan login
   - ✅ Redirect na `/dashboard` ili `/onboarding`

**Kako provjeriti:**
- Otvori **Browser Console** (F12 → Console)
- Trebao bi vidjeti: `requestSignupOtp` call bez errora

---

### ✅ SCENARIO 2: Dupli Signup (Identity Separation Check)

**Koraci:**
1. Ponovo idi na http://localhost:3000/signup
2. Unesi **isti email**: `test1@example.com`
3. Klikni "Continue"
4. **Očekuješ:**
   - ❌ Error poruka: **"An account with this email already exists. Please log in instead."**
   - ❌ NE šalje OTP kod
   - ❌ NE radi redirect

**Kako provjeriti:**
- Console log: `requestSignupOtp returned error`
- Error poruka prikazana na strani

---

### ✅ SCENARIO 3: Google Signup → Email Login Pokušaj

**Koraci:**
1. Idi na http://localhost:3000/signup
2. Klikni **"Continue with Google"**
3. Odaberi Google account (npr. `test2@gmail.com`)
4. Završi Google OAuth flow
5. **Logout**
6. Idi na http://localhost:3000/login
7. Unesi **isti Google email**: `test2@gmail.com`
8. Klikni "Continue" (pokušaj Email OTP login)
9. **Očekuješ:**
   - ❌ Error: **"This email is linked to Google Login. Please use 'Continue with Google' instead."**
   - ❌ NE šalje OTP kod

**Kako provjeriti:**
- Console: `requestLoginOtp blocked Google user`
- Error poruka vidljiva

---

### ✅ SCENARIO 4: Email User → Google Login Pokušaj

**Koraci:**
1. Signup sa Email OTP: `test3@example.com`
2. Logout
3. Pokušaj login sa Google koristeći **isti email**
4. **Očekuješ:**
   - ⚠️ Google može:
     - Linkati account (Supabase default behaviour)
     - Kreirati novi account
   - Ovisi o Supabase konfiguraciji

**Napomena:** Ovaj scenario možeš dodatno zaštititi ako želiš.

---

### ✅ SCENARIO 5: Login bez Signup

**Koraci:**
1. Idi na http://localhost:3000/login
2. Unesi email koji **ne postoji**: `nepostojeci@example.com`
3. Klikni "Continue"
4. **Očekuješ:**
   - ❌ Error: **"No account found with this email. Please sign up first."**
   - ❌ NE šalje OTP

**Kako provjeriti:**
- Console: `requestLoginOtp - user not found`
- Error message na ekranu

---

## 🔍 Debug Checklist

### U Browser Console (F12 → Console):

Kada radiš Email signup/login, trebao bi vidjeti:
```javascript
// Poziv server action
requestSignupOtp called with: test@example.com

// Ako ima error:
Error: This email is linked to Google Login...

// Ako je success:
{ success: true }
```

### U Network Tab (F12 → Network):

Filtriraj po `auth`:
- ✅ Vidiš poziv ka `/auth` endpoint-u
- ✅ Status 200 (success) ili 400 (validation error)
- ✅ Response body sadrži `{ success: true }` ili `{ error: "..." }`

### U Supabase Dashboard:

1. Idi na **Authentication → Users**
2. Trebao bi vidjeti kreiranog usera
3. Klikni na usera → provjeri:
   - **Email**
   - **Provider** (email ili google)
   - **app_metadata.provider**

---

## 🐛 Ako Nešto Ne Radi

### Error: "Missing Supabase admin credentials"
```bash
# Provjeri .env.local
cat .env.local | grep SUPABASE_SERVICE_ROLE_KEY

# Ako ne postoji, dodaj:
# SUPABASE_SERVICE_ROLE_KEY=tvoj_key_ovdje

# Restartuj server
npm run dev
```

### Google OAuth ne radi
1. **Provjeri Google Console:**
   - Redirect URI mora biti: `https://tvoj-projekt.supabase.co/auth/v1/callback`
   - OAuth Consent Screen: Status "Testing" ili "Published"

2. **Provjeri Supabase:**
   - Authentication → Providers → Google → Enabled: ON
   - Client ID i Secret uneseni

3. **Provjeri Browser Console:**
   - Vidiš li CORS error?
   - Vidiš li redirect loop?

### OTP Email ne stiže
1. Provjeri **Spam folder**
2. Supabase Dashboard → Authentication → Email Templates
3. Testiraj sa drugim email providerom (Gmail, Outlook)

---

## ✅ Sve Radi Kada:

- [x] Email signup kreira novog usera
- [x] Dupli signup blokiran sa error porukom
- [x] Google signup radi
- [x] Email login šalje OTP (ako user postoji)
- [x] Google user **ne može** koristiti Email OTP (error)
- [x] Email user **može** koristiti Email OTP
- [x] Login **bez signup** blokiran

---

## 📊 Quick Test Commands

```bash
# 1. Provjeri environment
npx tsx scripts/test-auth-setup.ts

# 2. Start dev server
npm run dev

# 3. U drugom terminalu - tail logs
# (opciono, da vidiš server logs)
tail -f .next/server.log
```

---

## 🎯 Finalni Test

Otvori **Incognito window** i napravi full flow:
1. Signup sa Email → Verify OTP → Login
2. Logout
3. Pokušaj signup opet sa istim email → Trebao bi biti blokiran
4. Pokušaj Google login sa drugim email → Trebao bi raditi

Ako sve ovo radi - **sistem je 100% spreman! 🎉**
