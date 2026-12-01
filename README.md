# UA Student Organizations Event Evaluation System

React + Vite frontend, Express + Prisma (SQLite) backend.

## Run it

```bash
npm install
npx prisma db push
npm run seed
npm run dev        # http://localhost:5173
```

## Who sees what

- **OSA** sees every organization and every event.
- **Organization presidents** are sent straight to their own organization's dashboard. They can't see any other organization.
- **Students** pick their program after logging in. They see the events of their department's organizations plus the UACSC.

## Where to edit things (logo, org names, programs, accounts)

See **[EDITING_GUIDE.md](EDITING_GUIDE.md)**. You can also search the code for `[EDIT:`.
