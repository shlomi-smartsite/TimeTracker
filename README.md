# Time Tracker - מערכת ניהול שעות עבודה

מערכת לניהול שעות עבודה עם React ו-Node.js

## מבנה הפרויקט

```
app/
├── client/          # React Frontend (Vite)
│   ├── src/
│   │   ├── components/    # קומפוננטות
│   │   ├── context/       # Context API
│   │   ├── pages/         # דפים
│   │   ├── services/      # API calls
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
└── server/          # Node.js Backend (Express)
    ├── src/
    │   ├── config/        # הגדרות
    │   ├── middleware/    # Middleware
    │   ├── routes/        # API routes
    │   └── index.js
    ├── prisma/
    │   └── schema.prisma
    └── package.json
```

## התקנה והרצה

### 1. התקן תלויות לשרת

```bash
cd server
npm install
```

### 2. הגדר את Prisma

```bash
cd server
npx prisma generate
npx prisma migrate dev --name init
```

### 3. הרץ את השרת

```bash
cd server
npm run dev
```

השרת ירוץ על: http://localhost:5000

### 4. התקן תלויות ל-Client

בטרמינל חדש:

```bash
cd client
npm install
```

### 5. הרץ את ה-Client

```bash
cd client
npm run dev
```

הקליינט ירוץ על: http://localhost:3000

## Features

✅ **הרשמה והתחברות**
- הרשמת משתמשים חדשים
- התחברות עם JWT
- הגנה על routes עם authentication

✅ **ניהול משתמשים**
- פרופיל משתמש
- תפקידים (עובד, מנהל, אדמין)

## טכנולוגיות

### Backend
- Node.js + Express
- Prisma ORM
- SQLite Database
- JWT Authentication
- bcryptjs

### Frontend
- React 18
- Vite
- React Router
- Axios
- Context API

## API Endpoints

### Authentication
- `POST /api/auth/register` - הרשמה
- `POST /api/auth/login` - התחברות

## המשך פיתוח

המערכת כרגע כוללת רק login ו-authentication. הפיצ'רים הבאים לפיתוח:
- רישום כניסה/יציאה (clock in/out)
- צפייה בהיסטוריית שעות
- דוחות שבועיים/חודשיים
- ניהול פרויקטים ומשימות
- ממשק מנהל
